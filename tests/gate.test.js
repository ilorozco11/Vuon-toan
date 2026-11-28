import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {DatabaseSync} from 'node:sqlite';
const source=await readFile(new URL('../build/server/index.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const env={};const origin='https://garden.example';
const request=(path='/',options={})=>new Request(origin+path,options);
class D1Statement{constructor(owner,statement){this.owner=owner;this.statement=statement;this.values=[]}bind(...values){this.values=values;return this}async first(){return this.statement.get(...this.values)||null}async all(){return {results:this.statement.all(...this.values)}}async run(){if(this.statement.columns().length)return {results:this.statement.all(...this.values)};const result=this.statement.run(...this.values);return {results:[],meta:{changes:Number(result.changes)}}}}
class MockD1{constructor(schema){this.sqlite=new DatabaseSync(':memory:');this.sqlite.exec('PRAGMA foreign_keys=ON;'+schema);this.failBatchAt=null}prepare(sql){return new D1Statement(this,this.sqlite.prepare(sql))}async batch(statements){this.sqlite.exec('BEGIN');try{const results=[];for(let i=0;i<statements.length;i++){if(this.failBatchAt===i){this.failBatchAt=null;throw Error('injected batch failure')}results.push(await statements[i].run())}this.sqlite.exec('COMMIT');return results}catch(error){this.sqlite.exec('ROLLBACK');throw error}}}
const schema=await readFile(new URL('../migrations/0001_vaults.sql',import.meta.url),'utf8')+await readFile(new URL('../migrations/0003_public_api_limits.sql',import.meta.url),'utf8');
const api=(path,{method='GET',auth,body}={})=>worker.fetch(request(path,{method,headers:{'X-Sync-Auth':auth||'',...(body?{Origin:origin,'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),{...env,VUON_DB:api.db});
test('app and assets open without cookies, secrets or database',async()=>{
 for(const path of ['/','/index.html','/app.js','/style.css','/icon.svg','/manifest.webmanifest','/state.js','/sync.js']){
  const r=await worker.fetch(request(path),{});assert.equal(r.status,200,path);assert.match(r.headers.get('Cache-Control'),/no-store/);
  const head=await worker.fetch(request(path,{method:'HEAD'}),{});assert.equal(head.status,200);assert.equal(await head.text(),'');
 }
 const html=await (await worker.fetch(request(),{})).text();assert.match(html,/src="app.js"/);assert.doesNotMatch(html,/type="password"/);
 const script=await (await worker.fetch(request('/app.js'),{})).text();assert.doesNotMatch(script,/action="\/logout"|Khóa ứng dụng/);
 assert.equal((await worker.fetch(request('/',{headers:{Cookie:'__Host-vuon_session=expired'}}),{})).status,200);
 assert.equal((await worker.fetch(request('/missing'),{})).status,404);
 assert.equal((await worker.fetch(request('/',{method:'POST'}),{})).status,405);
});
test('legacy login/logout routes redirect home and clear old cookies',async()=>{
 for(const path of ['/login','/logout'])for(const method of ['GET','HEAD','POST']){
  const r=await worker.fetch(request(path,{method,headers:{Origin:origin}}),{});
  assert.equal(r.status,303);assert.equal(r.headers.get('Location'),'/');assert.match(r.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal(await r.text(),'');
 }
 assert.equal((await worker.fetch(request('/login',{method:'POST',headers:{Origin:'https://evil.example'}}),{})).status,403);
});
test('public API keeps same-origin writes and reports missing database',async()=>{
 for(const path of ['/api/sync','/api/postcards']){
  for(const foreign of [undefined,'https://evil.example']){
   const r=await worker.fetch(request(path,{method:path.endsWith('sync')?'PUT':'POST',headers:foreign?{Origin:foreign}:{},body:'{}'}),{});assert.equal(r.status,403);
  }
  assert.equal((await worker.fetch(request(path),{})).status,503);
 }
 assert.equal((await worker.fetch(request('/api/missing'),{})).status,404);
});

test('D1 vault compare-and-swap keeps three immutable revisions and rolls back a failed batch',async()=>{
 api.db=new MockD1(schema);const auth='a'.repeat(64),syncId='b'.repeat(24);
 const put=async(baseRevision,tag)=>api('/api/sync',{method:'PUT',auth,body:{syncId,baseRevision,formatVersion:1,iv:'aXY=',ciphertext:Buffer.from(tag).toString('base64')}});
 let response=await put(0,'one');assert.equal(response.status,200);assert.equal((await response.json()).revision,1);
 response=await put(1,'two-a');assert.equal((await response.json()).revision,2);
 response=await put(1,'two-b');assert.equal(response.status,409);assert.equal((await response.json()).currentRevision,2);
 await put(2,'three');await put(3,'four');
 response=await api(`/api/sync/history?syncId=${syncId}`,{auth});assert.deepEqual((await response.json()).history.map(x=>x.revision),[4,3,2]);
 response=await api(`/api/sync?syncId=${syncId}`,{auth:'c'.repeat(64)});assert.equal(response.status,403);
 for(const path of [`/api/sync?syncId=${syncId}`,`/api/sync/history?syncId=${syncId}`])assert.equal((await api(path)).status,403);
 assert.equal((await api('/api/sync',{method:'PUT',body:{syncId,baseRevision:4,iv:'aXY=',ciphertext:'eA=='}})).status,403);
 api.db.failBatchAt=1;assert.equal((await put(4,'must-rollback')).status,503);
 response=await api(`/api/sync?syncId=${syncId}`,{auth});assert.equal((await response.json()).revision,4);
});

test('postcards enforce the strict allowlist and expiry',async()=>{
 api.db=new MockD1(schema);const payload={version:1,world:{id:'world-1',voxels:{'1,2,0':{material:'grass',color:0}},objects:[],links:{},nextId:1,camera:{zoom:1,rotation:0,panX:0,panY:0}}};
 let response=await api('/api/postcards',{method:'POST',body:payload});assert.equal(response.status,201);const created=await response.json();assert.match(created.code,/^\d{6}$/);
 response=await api('/api/postcards?code='+created.code,{});assert.equal(response.status,200);assert.deepEqual((await response.json()).payload,payload);
 response=await api('/api/postcards',{method:'POST',body:{...payload,childName:'free text'}});assert.equal(response.status,400);
 response=await api('/api/postcards',{method:'POST',body:{...payload,world:{...payload.world,voxels:{'99,2,0':{material:'grass',color:0}}}}});assert.equal(response.status,400);
 response=await api('/api/postcards',{method:'POST',body:{...payload,world:{...payload.world,objects:[{id:'o1',kind:'script',x:1,y:1,z:0,rotation:0,color:0,setting:0}],nextId:2}}});assert.equal(response.status,400);
 api.db.sqlite.prepare('UPDATE postcards SET expires_at=0 WHERE code=?').run(created.code);
 response=await api('/api/postcards?code='+created.code,{});assert.equal(response.status,404);
});

test('postcards round-trip all six exploration gifts and six harbor models',async()=>{
 const {explorationDecor}=await import('../dist/island-exploration.js');
 const {HARBOR_MODELS}=await import('../dist/harbor-catalog.js');
 api.db=new MockD1(schema);
 const objects=[...explorationDecor,...HARBOR_MODELS].map(([kind],i)=>({id:'o'+(i+1),kind,x:i,y:0,z:0,rotation:0,color:i%8,setting:0}));
 const payload={version:1,world:{id:'world-1',voxels:{},objects,links:{},nextId:objects.length+1,
  camera:{zoom:1,rotation:0,panX:0,panY:0}}};
 const response=await api('/api/postcards',{method:'POST',body:payload});
 assert.equal(response.status,201);
 const {code}=await response.json();
 const restored=await api('/api/postcards?code='+code);
 assert.deepEqual((await restored.json()).payload,payload);
});

test('durable admission spans isolates, credentials and API routes; missing IP is shared',async()=>{
 const second=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n// second public isolate').toString('base64'))).default;
 const db=new MockD1(schema),e={VUON_DB:db};
 const attempt=(i,headers={})=>(i%2?worker:second).fetch(request(i%2?'/api/sync':'/api/postcards',{method:i%2?'PUT':'POST',headers:{Origin:origin,'X-Sync-Auth':i.toString(16).padStart(64,'0'),...headers},body:'{}'}),e);
 const results=await Promise.all(Array.from({length:35},(_,i)=>attempt(i)));
 assert.equal(results.filter(r=>r.status===400).length,30);assert.equal(results.filter(r=>r.status===429).length,5);
 assert.ok(Number(results.find(r=>r.status===429).headers.get('Retry-After'))>0);
 assert.equal((await attempt(36,{'X-Forwarded-For':'192.0.2.99'})).status,429);
 db.sqlite.exec("UPDATE api_write_limits SET expires_at=0 WHERE bucket LIKE 'ip:%'");assert.equal((await attempt(37)).status,400);
 assert.equal(db.sqlite.prepare("SELECT count FROM api_write_limits WHERE bucket='global'").get().count,37);
 const offline={prepare(){throw Error('offline')}};
 assert.equal((await worker.fetch(request('/api/postcards',{method:'POST',headers:{Origin:origin},body:'{}'}),{VUON_DB:offline})).status,503);
 assert.equal((await worker.fetch(request(),{VUON_DB:offline})).status,200);
 const missing=new MockD1(await readFile(new URL('../migrations/0001_vaults.sql',import.meta.url),'utf8'));
 assert.equal((await worker.fetch(request('/api/postcards',{method:'POST',headers:{Origin:origin},body:'{}'}),{VUON_DB:missing})).status,503);
});

test('global admission bounds rotating-IP traffic and resets only on expiry',async()=>{
 const db=new MockD1(schema),e={VUON_DB:db};
 const attempt=i=>worker.fetch(request('/api/postcards',{method:'POST',headers:{Origin:origin,'CF-Connecting-IP':'192.0.2.'+i},body:'{}'}),e);
 const results=await Promise.all(Array.from({length:320},(_,i)=>attempt(i)));
 assert.equal(results.filter(r=>r.status===400).length,300);assert.equal(results.filter(r=>r.status===429).length,20);
 assert.equal(db.sqlite.prepare('SELECT COUNT(*) AS n FROM api_write_limits').get().n,301);
 db.sqlite.exec('UPDATE api_write_limits SET expires_at=0');assert.equal((await attempt(321)).status,400);
 assert.equal(db.sqlite.prepare("SELECT count FROM api_write_limits WHERE bucket='global'").get().count,1);
});

test('storage budget includes history, rolls back failed writes and preserves reads',async()=>{
 api.db=new MockD1(schema);const db=api.db.sqlite,auth='a'.repeat(64),syncId='b'.repeat(24);
 const put=(baseRevision,ciphertext='eA==')=>api('/api/sync',{method:'PUT',auth,body:{syncId,baseRevision,iv:'aXY=',ciphertext}});
 db.exec('UPDATE api_storage_quota SET limit_bytes=300');
 assert.equal((await put(0)).status,507);assert.equal(db.prepare('SELECT count(*) AS n FROM vaults').get().n,0);assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,0);
 db.exec('UPDATE api_storage_quota SET limit_bytes=2000');assert.equal((await put(0)).status,200);
 const before=db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes;
 assert.equal(before,(4+4+256)+(4+4+128));
 assert.equal((await put(1,'x'.repeat(1800))).status,507);
 assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,before);
 const loaded=await api('/api/sync?syncId='+syncId,{auth});assert.equal(loaded.status,200);assert.equal((await loaded.json()).revision,1);
 for(let n=1;n<=4;n++)assert.equal((await put(n)).status,200);
 assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,264+3*136);
 db.prepare('DELETE FROM vaults WHERE sync_id=?').run(syncId);assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,0);
});

test('postcard capacity uses bytes, releases expired cards and migration accounts for old data',async()=>{
 api.db=new MockD1(schema);const db=api.db.sqlite;
 db.prepare('INSERT INTO postcards VALUES (?,?,?)').run('123456','🌱',0);
 assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,132);
 db.exec('UPDATE api_storage_quota SET limit_bytes=132');
 assert.throws(()=>db.prepare('INSERT INTO postcards VALUES (?,?,?)').run('654321','x',9999999999),/storage_quota_exceeded/);
 await api('/api/postcards',{method:'POST',body:{}});assert.equal(db.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,0);
 const old=new MockD1(await readFile(new URL('../migrations/0001_vaults.sql',import.meta.url),'utf8'));
 old.sqlite.prepare('INSERT INTO postcards VALUES (?,?,?)').run('123456','🌱',9999999999);
 const migration=await readFile(new URL('../migrations/0003_public_api_limits.sql',import.meta.url),'utf8');old.sqlite.exec(migration);old.sqlite.exec(migration);
 assert.equal(old.sqlite.prepare('SELECT used_bytes FROM api_storage_quota').get().used_bytes,132);
});
