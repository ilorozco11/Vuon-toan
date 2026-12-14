import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Miniflare} from 'miniflare';
test('public app and token-protected backups work in workerd without site secrets or cookies',async()=>{
 // The pinned local workerd supports through 2026-08-06. Production retains its date.
 const mf=new Miniflare({modules:true,scriptPath:'build/server/index.js',compatibilityDate:'2026-08-06',d1Databases:['VUON_DB']});
 try{
  const home=await mf.dispatchFetch('http://local.test/');assert.equal(home.status,200);assert.match(await home.text(),/src="app.js"/);
  assert.equal((await mf.dispatchFetch('http://local.test/app.js')).status,200);
  for(const css of ['island-hud.css','harbor-and-archipelago.css','practice-mobile.css']){
   const url='http://local.test/styles/'+css;
   const response=await mf.dispatchFetch(url);assert.equal(response.status,200);
   assert.match(response.headers.get('Content-Type'),/^text\/css/);assert.ok((await response.text()).length>500);
   const head=await mf.dispatchFetch(url,{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  }
  assert.equal((await mf.dispatchFetch('http://local.test/styles/missing.css')).status,404);
  const legacy=await mf.dispatchFetch('http://local.test/login',{redirect:'manual'});assert.equal(legacy.status,303);assert.equal(legacy.headers.get('Location'),'/');
  const db=await mf.getD1Database('VUON_DB');const sql=await readFile('migrations/0001_vaults.sql','utf8');
  for(const statement of sql.replace(/--[^\n]*/g,'').split(';').filter(s=>s.trim()))await db.prepare(statement).run();
  const limits=await readFile('migrations/0003_public_api_limits.sql','utf8');
  for(const statement of limits.split('-- statement').slice(1))await db.prepare(statement).run();
  const syncId='b'.repeat(24),auth='a'.repeat(64);
  const created=await mf.dispatchFetch('http://local.test/api/sync',{method:'PUT',headers:{Origin:'http://local.test','Content-Type':'application/json','X-Sync-Auth':auth},body:JSON.stringify({syncId,baseRevision:0,iv:'aXY=',ciphertext:'eA=='})});
  assert.equal(created.status,200);assert.equal((await created.json()).revision,1);
  const url='http://local.test/api/sync?syncId='+syncId;
  assert.equal((await mf.dispatchFetch(url)).status,403);
  const loaded=await mf.dispatchFetch(url,{headers:{'X-Sync-Auth':auth}});assert.equal(loaded.status,200);assert.equal((await loaded.json()).ciphertext,'eA==');
  const card={version:1,world:{id:'world-1',voxels:{},objects:[],links:{},nextId:1,camera:{zoom:1,rotation:0,panX:0,panY:0}}};
  const posted=await mf.dispatchFetch('http://local.test/api/postcards',{method:'POST',headers:{Origin:'http://local.test'},body:JSON.stringify(card)});assert.equal(posted.status,201);
  const code=(await posted.json()).code;assert.equal((await mf.dispatchFetch('http://local.test/api/postcards?code='+code)).status,200);
  await db.prepare('DELETE FROM postcards WHERE code=?').bind(code).run();
  await db.prepare('DELETE FROM api_write_limits').run();
  const requests=await Promise.all(Array.from({length:35},()=>mf.dispatchFetch('http://local.test/api/postcards',{method:'POST',headers:{Origin:'http://local.test'},body:'{}'})));
  assert.equal(requests.filter(r=>r.status===400).length,30);assert.equal(requests.filter(r=>r.status===429).length,5);
  await db.prepare('DELETE FROM api_write_limits').run();
  await db.prepare('UPDATE api_storage_quota SET limit_bytes=1200').run();
  const creates=await Promise.all(Array.from({length:12},(_,i)=>mf.dispatchFetch('http://local.test/api/sync',{method:'PUT',headers:{Origin:'http://local.test','X-Sync-Auth':auth},body:JSON.stringify({syncId:i.toString(16).padStart(24,'0'),baseRevision:0,iv:'aXY=',ciphertext:'eA=='})})));
  assert.equal(creates.filter(r=>r.status===200).length,2);assert.equal(creates.filter(r=>r.status===507).length,10);
  assert.equal((await db.prepare('SELECT used_bytes FROM api_storage_quota').first()).used_bytes,1200);
  assert.equal((await db.prepare('SELECT count(*) AS n FROM vaults').first()).n,3);
 }finally{await mf.dispose()}
});
