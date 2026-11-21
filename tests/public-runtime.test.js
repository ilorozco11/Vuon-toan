import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Miniflare} from 'miniflare';
test('public app and token-protected backups work in workerd without site secrets or cookies',async()=>{
 // The pinned local workerd supports through 2026-08-06. Production retains its date.
 const mf=new Miniflare({modules:true,scriptPath:'build/server/index.js',compatibilityDate:'2026-08-06',d1Databases:['VUON_DB']});
 try{
  const home=await mf.dispatchFetch('http://local.test/');assert.equal(home.status,200);assert.match(await home.text(),/src="app.js"/);
  assert.equal((await mf.dispatchFetch('http://local.test/app.js')).status,200);
  const legacy=await mf.dispatchFetch('http://local.test/login',{redirect:'manual'});assert.equal(legacy.status,303);assert.equal(legacy.headers.get('Location'),'/');
  const db=await mf.getD1Database('VUON_DB');const sql=await readFile('migrations/0001_vaults.sql','utf8');
  for(const statement of sql.replace(/--[^\n]*/g,'').split(';').filter(s=>s.trim()))await db.prepare(statement).run();
  const syncId='b'.repeat(24),auth='a'.repeat(64);
  const created=await mf.dispatchFetch('http://local.test/api/sync',{method:'PUT',headers:{Origin:'http://local.test','Content-Type':'application/json','X-Sync-Auth':auth},body:JSON.stringify({syncId,baseRevision:0,iv:'aXY=',ciphertext:'eA=='})});
  assert.equal(created.status,200);assert.equal((await created.json()).revision,1);
  const url='http://local.test/api/sync?syncId='+syncId;
  assert.equal((await mf.dispatchFetch(url)).status,403);
  const loaded=await mf.dispatchFetch(url,{headers:{'X-Sync-Auth':auth}});assert.equal(loaded.status,200);assert.equal((await loaded.json()).ciphertext,'eA==');
 }finally{await mf.dispose()}
});
