import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { readFileSync, realpathSync, existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { plan } from '../scripts/deploy/plan';
import { publishedRevision } from '../scripts/deploy/revision';
import { projectOperational } from '../server/accounts/operational';
import { openAccountsDb } from '../server/accounts/db';
import { createVault } from '../server/accounts/vault';
import { importOperational } from '../server/accounts/import';

test('dependências declaradas estão instaladas no próprio projeto', () => {
  const pkg = JSON.parse(readFileSync('package.json','utf8'));
  const local = realpathSync('.') + sep + 'node_modules' + sep;
  for (const name of Object.keys({...pkg.dependencies,...pkg.devDependencies})) {
    const folder = resolve('node_modules',name);
    assert.ok(existsSync(join(folder,'package.json')) && realpathSync(folder).startsWith(local),name);
  }
});

test('publicação e reversão não executam por padrão nem aceitam destinos arbitrários',()=>{
  for (const name of ['site','prices','accounts','commerce']) {
    assert.equal(plan([name]).apply,false);
    assert.equal(plan(['health',name]).apply,false);
    assert.equal(plan(['rollback',name,'--dry-run']).apply,false);
    assert.equal(plan([name,'--apply']).apply,true);
  }
  for (const args of [['rollback'],['site','--apply','--dry-run'],['__proto__'],['unknown']])
    assert.throws(()=>plan(args));
});

test('deploy exige main limpa no repositório oficial e o mesmo commit remoto', () => {
  const head = 'a'.repeat(40);
  const responses: Record<string, string> = {
    branch: 'main', status: '', remote: 'https://github.com/alexmendes92/ArenaCardsEscolher.git',
    'rev-parse': head, 'ls-remote': head + '\trefs/heads/main',
  };
  const read = (name: string) => responses[name];
  assert.equal(publishedRevision(read), head);
  for (const [command, result] of [
    ['branch', 'teste'], ['status', '?? local'], ['remote', 'git@github.com:outro/clone'],
    ['ls-remote', 'b'.repeat(40) + '\trefs/heads/main'], ['rev-parse', 'inválido'],
  ]) {
    assert.throws(() => publishedRevision(name => name === command ? result : read(name)));
  }
});

test('CRM v1 valida campos, simula em memória e reaplica sem duplicar candidatos',async t=>{
  const record = {id:'abc',name:'Cliente Teste',phone:'11900000000',address:null,
    city:null,state:null,zipCode:null,orderCount:1};
  const raw = {version:1,customers:[record],contacts:[
    {id:'abc',name:'Teste Dois',phone:null,email:null,status:'CLIENTE'},
  ]};
  assert.throws(()=>projectOperational({...raw,version:2}));
  assert.throws(()=>projectOperational({...raw,customers:[{...record,extra:'privado'}]}));
  assert.throws(()=>projectOperational({...raw,customers:[record,record]}));
  const projected = projectOperational(raw);
  assert.deepEqual(projected.map(r=>r.id),['abc','contato:abc']);
  const db = await openAccountsDb();
  t.after(()=>db.close());
  const vault = createVault(randomBytes(32));
  assert.equal((await importOperational(db,vault,projected,true)).state,'simulation');
  assert.equal((await importOperational(db,vault,projected)).state,'imported');
  assert.equal((await importOperational(db,vault,projected)).state,'unchanged');
});

test('proxy HTTPS confia somente em redes Cloudflare, substitui IPs e não serve o snapshot do release', async () => {
  const { readFileSync } = await import('node:fs');
  const conf = readFileSync(new URL('../infra/nginx/arenacards-escolher.conf', import.meta.url), 'utf8');
  const trusted = [...conf.matchAll(/set_real_ip_from\s+(\S+);/g)].map(match => match[1]);
  assert.equal(new Set(trusted).size, 22);
  assert.equal(trusted.filter(cidr => cidr?.includes(':')).length, 7);
  assert.doesNotMatch(conf, /\/0;|\$proxy_add_x_forwarded_for|\$http_x_forwarded_for/);
  assert.equal(conf.match(/real_ip_header CF-Connecting-IP;/g)?.length, 1);
  for (const route of ['/api/conta/', '/api/admin/precos/', '/api/solicitar-contato', '/api/prazo-entrega']) {
    const block = conf.split(route + ' {')[1]?.split('}')[0] ?? '';
    assert.ok(block.includes('proxy_set_header X-Forwarded-For $remote_addr;'));
    assert.ok(block.includes('proxy_set_header X-Real-IP $remote_addr;'));
  }
  assert.match(conf, /location = \/precos\.snapshot\.json\s*\{\s*proxy_pass http:\/\/127\.0\.0\.1:3202\/api\/precos\/snapshot;/);
});
