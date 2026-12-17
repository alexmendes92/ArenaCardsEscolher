import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { commerce } from '../server/commerce/app';
import { openStore } from '../server/commerce/requests/store';
import { configureSupport, forwardOne } from '../server/commerce/integrations/relay';
import { queueStatus, recoverInterrupted } from '../server/commerce/requests/store';

const panel = configureSupport('panel');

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

test('atendimento: destino explícito e exclusivo em produção', () => {
  assert.deepEqual(configureSupport(),{kind:'off'});
  assert.throws(() => configureSupport(undefined,undefined,undefined,true));
  assert.throws(() => configureSupport('outro'));
  assert.throws(() => configureSupport('panel','https://relay.invalid','test'));
  assert.throws(() => configureSupport('off',undefined,'test'));
  assert.throws(() => configureSupport('relay','https://relay.invalid'));
  assert.throws(() => configureSupport('relay','http://relay.invalid','test'));
  assert.throws(() => configureSupport('relay','https://user@relay.invalid','test'));
});

test('painel: grava primeiro, mantém o protocolo local e entrega apenas o necessário', async t => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const app = commerce(db, undefined, panel);
  const path = '/api/solicitar-contato';
  const calls: {url:string;init:RequestInit}[] = [];
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit) => {
    calls.push({url,init});
    return Response.json({success:true,id:'demo',protocol:'EXT123',private:'omit'}, {status:201});
  });
  const probe = await app.request(path);
  assert.equal(probe.status,405);
  assert.equal(probe.headers.get('x-arena-service'),'commerce');
  assert.equal(probe.headers.get('allow'),'POST');
  assert.equal((await post(app,{...data,phone:'x'})).status,400);
  assert.equal((await post(app,{...data,message:'a'.repeat(65536)})).status,413);
  const res = await app.request(path, {method:'POST',body:JSON.stringify({...data,secret:'omit'}),headers:{
    'Content-Type':'application/json','X-Real-IP':'192.0.2.1','CF-Connecting-IP':'192.0.2.2',
    Cookie:'omit', Authorization:'omit', 'X-Forwarded-For':'192.0.2.3',
  }});
  assert.equal(res.status,201);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const local = await res.json();
  assert.match(local.protocol,/^[A-F0-9]{6}$/);
  assert.equal((await post(app,data)).status,200);
  assert.equal(calls.length,0);
  assert.deepEqual(await (await app.request('/health')).json(),{
    ok:true,contact:'local',shipping:'local',support:'panel',quotes:'estimate',
    queue:{pending:1,sending:0,review:0},
  });
  await Promise.all([forwardOne(db,panel),forwardOne(db,panel)]);
  assert.equal(calls.length,1);
  const {url,init} = calls[0];
  assert.equal(url,'http://127.0.0.1:3008/api/direct-sales/request');
  assert.equal(init.redirect,'error');
  assert.equal(init.method,'POST');
  assert.deepEqual(JSON.parse(String(init.body)), {
    customerName:data.customerName, phone:'5511900000000', anoCopa:'2026',
    message:'[ArenaCards #'+local.protocol+']\n'+data.message,
    items:[{code:'BRA1',quantity:99,edition:'2022'}],idempotencyKey:data.idempotencyKey,
  });
  assert.deepEqual(Object.fromEntries(new Headers(init.headers)),
    {'content-type':'application/json',accept:'application/json','x-real-ip':'192.0.2.1'});
  assert.deepEqual(await (await post(app,data)).json(),{...local,deduplicated:true});
  const row = db.prepare('SELECT * FROM requests').get()!;
  assert.equal(row.state,'sent');
  assert.equal(row.external_id,'demo');
  assert.equal(row.external_protocol,'EXT123');
  assert.equal(db.prepare('SELECT * FROM support_jobs').get(),undefined);
});

test('atendimento: sem conexão ou 429 aguarda; retoma após reinício com a mesma chave', async t => {
  const dir = mkdtempSync(join(tmpdir(),'ac-support-'));
  const file = join(dir,'test.sqlite');
  let db = openStore(file);
  t.after(() => { db.close(); rmSync(dir,{recursive:true,force:true}); });
  const mock = t.mock.method(globalThis,'fetch',async () => {
    throw new TypeError('offline',{cause:{code:'ECONNREFUSED'}});
  });
  const app = commerce(db,undefined,panel);
  const local = await (await post(app,data)).json();
  assert.ok(local.success);
  await forwardOne(db,panel);
  await forwardOne(db,panel);
  assert.equal(mock.mock.callCount(),1);
  assert.equal(queueStatus(db).pending,1);
  db.close();
  db = openStore(file);
  assert.equal(recoverInterrupted(db),0);
  assert.equal((await (await post(commerce(db,undefined,panel),data)).json()).id,local.id);
  db.exec('UPDATE support_jobs SET due=0');
  mock.mock.mockImplementation(async () => new Response(null,{status:429,headers:{'Retry-After':'120'}}));
  const now = Date.now();
  await forwardOne(db,panel);
  const job = db.prepare('SELECT due, attempts FROM support_jobs').get()!;
  assert.equal(job.attempts,2);
  assert.ok(Number(job.due) >= now+120000);
  db.exec('UPDATE support_jobs SET due=0');
  mock.mock.mockImplementation(async () => Response.json({success:true,id:'d',protocol:'EX1234'}));
  await forwardOne(db,panel);
  assert.equal(mock.mock.callCount(),3);
  assert.equal(db.prepare('SELECT state FROM requests').get()?.state,'sent');
});

test('atendimento: ambiguidade ou envio interrompido exige revisão, nunca retry cego', async t => {
  const db = openStore(':memory:');
  t.after(()=>db.close());
  const app = commerce(db,undefined,panel);
  const mock = t.mock.method(globalThis,'fetch',async () => { throw new Error('timeout'); });
  for (const [index,response] of [undefined,new Response(null,{status:502}),
    Response.json({success:true,id:'d',protocol:' '}),new Response('html')].entries()) {
    if (response) mock.mock.mockImplementation(async () => response);
    assert.equal((await post(app,{...data,idempotencyKey:null,message:String(index)})).status,201);
    await assert.rejects(forwardOne(db,panel));
    await forwardOne(db,panel);
    assert.equal(mock.mock.callCount(),index+1);
  }
  await post(app,data);
  db.exec("UPDATE requests SET state='sending' WHERE state='pending'");
  assert.equal(recoverInterrupted(db),1);
  await forwardOne(db,panel);
  assert.deepEqual(queueStatus(db),{pending:0,sending:0,review:5});
  assert.equal(mock.mock.callCount(),4);
  assert.equal(db.prepare('SELECT * FROM support_jobs').get(),undefined);
});

test('atendimento: gravação atômica, sem exportar antigos nem trocar destino', async t => {
  const db = openStore(':memory:');
  t.after(()=>db.close());
  const app = commerce(db,undefined,panel);
  db.exec("CREATE TRIGGER blocked BEFORE INSERT ON support_jobs BEGIN SELECT RAISE(ABORT,'fail'); END");
  assert.equal((await post(app,data)).status,503);
  assert.equal(db.prepare('SELECT * FROM requests').get(),undefined);
  db.exec('DROP TRIGGER blocked');
  await post(commerce(db),data);
  db.exec("UPDATE requests SET state='pending'"); // registro legado, sem trabalho autorizado
  const mock = t.mock.method(globalThis,'fetch',async () => Response.json({success:true,id:'d',protocol:'demo'}));
  await forwardOne(db,panel);
  const relay = configureSupport('relay','https://integrador.invalid/receber','test');
  await post(commerce(db,undefined,relay),{...data,idempotencyKey:null,message:'Novo'});
  await forwardOne(db,panel);
  await forwardOne(db,configureSupport('relay','https://outro.invalid','test'));
  assert.equal(mock.mock.callCount(),0);
  await forwardOne(db,relay);
  assert.equal(mock.mock.callCount(),1);
});

test('atendimento: preserva listas extensas e mensagem no limite sem truncar', async t => {
  const db = openStore(':memory:');
  t.after(()=>db.close());
  const app = commerce(db,undefined,panel);
  const items = Array.from({length:600},(_,i)=>({code:'BRA'+i,nome:'x'.repeat(55)}));
  const message = 'a'.repeat(8000);
  assert.equal((await post(app,{...data,items,message})).status,201);
  let body = '';
  t.mock.method(globalThis,'fetch',async (_:string,init:RequestInit) => {
    body = String(init.body);
    return Response.json({success:true,id:'d',protocol:'demo'});
  });
  await forwardOne(db,panel);
  assert.ok(Buffer.byteLength(body)<=65536);
  assert.equal(JSON.parse(body).message,message);
  assert.deepEqual(JSON.parse(body).items,items);
});

test('frete: mesmo com atendimento ativo usa só SuperFrete ou estimativa identificada', async t => {
  const db = openStore(':memory:');
  t.after(()=>db.close());
  const path = '/api/prazo-entrega';
  const payload = {toCep:'03758-030',quantity:3};
  const urls: string[] = [];
  let response = Response.json([{error:'indisponível'}]);
  t.mock.method(globalThis,'fetch',async (url:string,init:RequestInit) => {
    urls.push(url);
    assert.equal(new Headers(init.headers).get('authorization'),'Bearer test');
    assert.equal(init.redirect,'error');
    return response;
  });
  const app = commerce(db,'test',panel);
  assert.equal((await app.request(path)).status,405);
  assert.equal((await post(app,{toCep:'x'},path)).status,400);
  assert.equal((await (await post(commerce(db,undefined,panel),payload,path)).json()).fallback,true);
  assert.equal(urls.length,0);
  for (response of [response,new Response(null,{status:503}),Response.json([{id:1,name:'PAC',price:null}])]) {
    const result = await (await post(app,payload,path)).json();
    assert.equal(result.fallback,true);
    assert.equal(result.options.length,4);
  }
  response = Response.json([{id:2,name:'PAC',price:'18.5',delivery_time:4}]);
  const quote = await (await post(app,payload,path)).json();
  assert.equal(quote.options[1].price,18.5);
  assert.equal(quote.fallback,undefined);
  assert.deepEqual(urls,Array(4).fill('https://api.superfrete.com/api/v0/calculator'));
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
  const relay = configureSupport('relay','https://integrador.invalid/receber','test');
  await post(commerce(db,undefined,relay),data);
  const mock = t.mock.method(globalThis,'fetch',async () => Response.json({success:true}));
  await assert.rejects(forwardOne(db,relay));
  await forwardOne(db,relay);
  assert.equal(mock.mock.calls.length,1);
  assert.equal(db.prepare('SELECT state FROM requests').get()?.state,'review');
  await post(commerce(db,undefined,relay),{...data,idempotencyKey:undefined,message:'Novo'});
  mock.mock.mockImplementation(async () => Response.json({success:true, id:'dest',protocol:'abc123'}));
  await Promise.all([forwardOne(db,relay),forwardOne(db,relay)]);
  assert.equal(mock.mock.calls.length,2);
  assert.equal(db.prepare("SELECT external_id FROM requests WHERE state='sent'").get()?.external_id,'dest');
});

test('contato: retirada não persiste endereço, prazo, nome de arquivo ou serviço inventado', async t => {
  const db = openStore(':memory:');
  t.after(() => db.close());
  const app = commerce(db);
  for (const delivery of [
    { serviceId: 'retirada', deliveryDays: 3 },
    ...[0, 181, -1, '2'].map(deliveryDays => ({ serviceId: 'pac', deliveryDays })),
  ]) assert.equal((await post(app, { ...data, delivery })).status, 400);
  const res = await post(app, {
    ...data, attachmentNames: ['documento-privado.pdf'],
    delivery: { serviceId: 'retirada', deliveryDays: 0, cep: '01310100', addressText: 'Paulista', serviceName: 'injetado' },
  });
  assert.ok(res.ok);
  const row = db.prepare('SELECT payload FROM requests').get()!;
  const stored = JSON.parse(String(row.payload));
  assert.deepEqual(stored.delivery, { serviceId: 'retirada', serviceName: 'Retirada presencial em São Paulo/SP · A combinar' });
  assert.deepEqual(stored.attachmentNames, ['Anexo local 1']);
  assert.doesNotMatch(String(row.payload), /privado|Paulista|01310100|injetado/);
});
