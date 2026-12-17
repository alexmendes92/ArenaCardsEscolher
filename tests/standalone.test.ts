import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { randomBytes } from 'node:crypto';
import { readFileSync, realpathSync, existsSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { plan } from '../scripts/deploy/plan';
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
