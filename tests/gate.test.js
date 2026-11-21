import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {DatabaseSync} from 'node:sqlite';
const source=await readFile(new URL('../build/server/index.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const env={};const origin='https://garden.example';
const request=(path='/',options={})=>new Request(origin+path,options);
class D1Statement{constructor(owner,statement){this.owner=owner;this.statement=statement;this.values=[]}bind(...values){this.values=values;return this}async first(){return this.statement.get(...this.values)||null}async all(){return {results:this.statement.all(...this.values)}}async run(){const result=this.statement.run(...this.values);return {meta:{changes:Number(result.changes)}}}}
class MockD1{constructor(schema){this.sqlite=new DatabaseSync(':memory:');this.sqlite.exec('PRAGMA foreign_keys=ON;'+schema);this.failBatchAt=null}prepare(sql){return new D1Statement(this,this.sqlite.prepare(sql))}async batch(statements){this.sqlite.exec('BEGIN');try{const results=[];for(let i=0;i<statements.length;i++){if(this.failBatchAt===i){this.failBatchAt=null;throw Error('injected batch failure')}results.push(await statements[i].run())}this.sqlite.exec('COMMIT');return results}catch(error){this.sqlite.exec('ROLLBACK');throw error}}}
const schema=await readFile(new URL('../migrations/0001_vaults.sql',import.meta.url),'utf8');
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
 api.db.failBatchAt=1;await assert.rejects(()=>put(4,'must-rollback'),/injected batch failure/);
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
