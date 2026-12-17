import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commerce } from '../server/commerce/app';
import { openStore } from '../server/commerce/requests/store';
import { forwardOne } from '../server/commerce/integrations/relay';
import { modes } from '../server/commerce/integrations/panel';

const data = {
  customerName:'Cliente Teste', phone:'(11) 90000-0000', message:'Copa BRA1',
  items:[{code:'BRA1',quantity:200,edition:'2022',precoVenda:999}],
  idempotencyKey:'test_12345',
};

function post(app: ReturnType<typeof commerce>, body: unknown, path = '/api/solicitar-contato') {
  return app.request(path, {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body),
  });
}

test('frete: CEP, limite, estimativa e cotação autenticada', async t => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const path = '/api/prazo-entrega';
  const app = commerce(db);
  assert.equal((await post(app,{toCep:'123'},path)).status,400);
  assert.equal((await post(app,{toCep:'1'.repeat(513)},path)).status,413);
  const payload = {toCep:'03758-030',quantity:400};
  const response = await post(app,payload,path);
  assert.equal(response.headers.get('cache-control'),'no-store');
  const result = await response.json();
  assert.equal(result.fallback,true);
  assert.equal(result.cep,'03758030');
  assert.deepEqual(result.options.map((o: {id:string})=>o.id),['retirada','17','2','1']);
  assert.equal(result.options[1].price,12.3);
  t.mock.method(globalThis,'fetch',async (_:string, options: RequestInit) => {
    assert.equal(JSON.parse(String(options.body)).package.weight,0.5);
    return Response.json([{id:2,name:'PAC',price:'18.5',delivery_time:4}]);
  });
  const quote = await (await post(commerce(db,'test'),payload,path)).json();
  assert.equal(quote.options[1].price,18.5);
  assert.equal(quote.options[1].deliveryDays,4);
});

test('comércio: modos explícitos na produção, sem troca silenciosa de operador', () => {
  assert.deepEqual(modes(), {contact:'local',shipping:'local'});
  assert.throws(() => modes(undefined,'panel',true));
  assert.throws(() => modes('panel',undefined,true));
  assert.throws(() => modes('outro','panel'));
  assert.deepEqual(modes('panel','local',true), {contact:'panel',shipping:'local'});
});

test('painel: um único destino por envio, sem copiar credenciais ou gerar outro protocolo', async t => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const app = commerce(db, undefined, modes('panel','panel'));
  const path = '/api/solicitar-contato';
  const calls: {url:string;init:RequestInit}[] = [];
  let response = Response.json({success:true,id:'demo',protocol:'ABC123',private:'omit'}, {status:201});
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit) => {
    calls.push({url,init});
    return response;
  });
  const probe = await app.request(path);
  assert.equal(probe.status,405);
  assert.equal(probe.headers.get('x-arena-service'),'commerce');
  assert.equal(probe.headers.get('allow'),'POST');
  assert.equal((await post(app,{...data,phone:'x'})).status,400);
  assert.equal((await post(app,{...data,message:'a'.repeat(65536)})).status,413);
  assert.equal(calls.length,0);
  const res = await app.request(path, {method:'POST',body:JSON.stringify(data),headers:{
    'Content-Type':'application/json','X-Real-IP':'192.0.2.1','CF-Connecting-IP':'192.0.2.2',
    Cookie:'omit', Authorization:'omit', 'X-Forwarded-For':'192.0.2.3',
  }});
  assert.equal(res.status,201);
  assert.equal(res.headers.get('cache-control'),'no-store');
  assert.deepEqual(await res.json(),{success:true,id:'demo',protocol:'ABC123'});
  const {url,init} = calls[0];
  assert.equal(url,'http://127.0.0.1:3008/api/direct-sales/request');
  assert.equal(init.redirect,'error');
  assert.equal(init.method,'POST');
  assert.equal(init.body,JSON.stringify(data));
  assert.deepEqual(Object.fromEntries(new Headers(init.headers)),
    {'content-type':'application/json',accept:'application/json','x-real-ip':'192.0.2.1'});
  response = Response.json({success:true,id:'demo',protocol:'ABC123',deduplicated:true});
  const duplicate = await post(app,data);
  assert.equal(duplicate.status,200);
  assert.equal((await duplicate.json()).deduplicated,true);
  response = new Response('restrito',{status:429,headers:{'Retry-After':'120'}});
  const blocked = await post(app,data);
  assert.equal(blocked.status,429);
  assert.equal(blocked.headers.get('retry-after'),'120');
  assert.doesNotMatch(await blocked.text(),/restrito/);
  for (response of [Response.json({success:true,id:'demo',protocol:' '}),
    new Response('erro',{status:502}),new Response('html')]) {
    const rejected = await post(app,data);
    assert.equal(rejected.status,503);
    assert.equal((await rejected.json()).success,false);
  }
  assert.equal(calls.length,6);
  const offline = t.mock.method(globalThis,'fetch',async () => { throw new Error('timeout'); });
  assert.equal((await post(app,data)).status,503);
  assert.equal(offline.mock.callCount(),1);
  assert.equal(db.prepare('SELECT * FROM requests').all().length,0);
});

test('painel: preserva opções e fallback do frete, descarta CEP divergente', async t => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const app = commerce(db,undefined,modes('local','panel'));
  const path = '/api/prazo-entrega';
  const payload = {toCep:'03758-030',quantity:3};
  const expected = {success:true,cep:'03758030',fallback:true,options:[{
    id:'retirada',name:'Retirada',service:'BALCAO',price:0,formattedPrice:'Grátis',
    deliveryDays:0,description:'Balcão',
  }]};
  const call = t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit) => {
    assert.equal(url,'http://127.0.0.1:3008/api/direct-sales/frete');
    assert.deepEqual(JSON.parse(String(init.body)),{toCep:'03758030',quantity:3});
    return Response.json(expected);
  });
  assert.equal((await app.request(path)).status,405);
  assert.equal((await post(app,{toCep:'x'},path)).status,400);
  assert.equal(call.mock.callCount(),0);
  assert.deepEqual(await (await post(app,payload,path)).json(),expected);
  expected.cep = '00000000';
  assert.equal((await post(app,payload,path)).status,503);
  assert.equal(call.mock.callCount(),2);
});

test('contato: grava uma vez, inclusive com pedidos simultâneos e reinício', async t => {
  const dir = mkdtempSync(join(tmpdir(),'ac-commerce-'));
  const file = join(dir,'test.sqlite');
  let db = openStore(file);
  t.after(() => { db.close(); rmSync(dir,{recursive:true,force:true}); });
  const app = commerce(db);
  const pair = await Promise.all([post(app,data),post(app,data)]);
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,201]);
  const [a,b] = await Promise.all(pair.map(r=>r.json()));
  assert.ok(a.id && a.protocol);
  assert.equal(a.id,b.id);
  db.close();
  db = openStore(file);
  const reopened = commerce(db);
  for (const changed of [{message:'outra'}, {idempotencyKey:'test_00000',phone:'+5511900000000'}]) {
    const res = await post(reopened,{...data,...changed});
    assert.equal(res.status,200);
    assert.deepEqual(await res.json(),{success:true,id:a.id,protocol:a.protocol,deduplicated:true});
  }
  const rows = db.prepare('SELECT payload FROM requests').all();
  assert.equal(rows.length,1);
  const [item] = JSON.parse(String(rows[0].payload)).items;
  assert.equal(item.quantidade,99);
  assert.equal(item.precoVenda,0);
});

test('contato: limites e falhas de persistência nunca confirmam recebimento',async t=>{
  const db = openStore(':memory:');
  t.after(()=>db.close());
  const app = commerce(db);
  for (const bad of [{phone:'1'},{message:''},{items:Array(601).fill({})},
      {message:'a'.repeat(8001)},{idempotencyKey:'!'}]) {
    assert.equal((await post(app,{...data,...bad})).status,400);
  }
  assert.equal((await post(app,{...data,message:'ç'.repeat(33000)})).status,413);
  db.exec('PRAGMA query_only=ON');
  assert.equal((await post(app,data)).status,503);
  db.exec('PRAGMA query_only=OFF');
  assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get()?.n,0);
  for(let i=0;i<10;i++){
    assert.equal((await post(app,{...data,idempotencyKey:undefined,message:String(i)})).status,201);
  }
  const limit = await post(app,data);
  assert.equal(limit.status,429);
  assert.ok(limit.headers.has('retry-after'));
});

test('relay opt-in: só recibo válido confirma; resposta ambígua exige revisão',async t=>{
  const db = openStore(':memory:');
  t.after(()=>db.close());
  await post(commerce(db),data);
  const url = new URL('https://integrador.invalid/receber');
  await assert.rejects(forwardOne(db,new URL('http://integrador.invalid'),'test'));
  const mock = t.mock.method(globalThis,'fetch',async () => Response.json({success:true}));
  await assert.rejects(forwardOne(db,url,'test'));
  await forwardOne(db,url,'test');
  assert.equal(mock.mock.calls.length,1);
  assert.equal(db.prepare('SELECT state FROM requests').get()?.state,'review');
  await post(commerce(db),{...data,idempotencyKey:undefined,message:'Novo'});
  mock.mock.mockImplementation(async () => Response.json({success:true, id:'dest',protocol:'abc123'}));
  await Promise.all([forwardOne(db,url,'test'),forwardOne(db,url,'test')]);
  assert.equal(mock.mock.calls.length,2);
  assert.equal(db.prepare("SELECT external_id FROM requests WHERE state='sent'").get()?.external_id,'dest');
});
