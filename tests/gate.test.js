import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {DatabaseSync} from 'node:sqlite';
const source=await readFile(new URL('../build/server/index.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const env={SITE_PASSWORD:'test-password-only',SESSION_SECRET:crypto.randomUUID()};const origin='https://garden.example';
const request=(path='/',options={})=>new Request(origin+path,options);
const post=(password,extra={})=>request('/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded',...extra},body:new URLSearchParams({password})});
class D1Statement{constructor(owner,statement){this.owner=owner;this.statement=statement;this.values=[]}bind(...values){this.values=values;return this}async first(){return this.statement.get(...this.values)||null}async all(){return {results:this.statement.all(...this.values)}}async run(){const result=this.statement.run(...this.values);return {meta:{changes:Number(result.changes)}}}}
class MockD1{constructor(schema){this.sqlite=new DatabaseSync(':memory:');this.sqlite.exec('PRAGMA foreign_keys=ON;'+schema);this.failBatchAt=null}prepare(sql){return new D1Statement(this,this.sqlite.prepare(sql))}async batch(statements){this.sqlite.exec('BEGIN');try{const results=[];for(let i=0;i<statements.length;i++){if(this.failBatchAt===i){this.failBatchAt=null;throw Error('injected batch failure')}results.push(await statements[i].run())}this.sqlite.exec('COMMIT');return results}catch(error){this.sqlite.exec('ROLLBACK');throw error}}}
const schema=await readFile(new URL('../migrations/0001_vaults.sql',import.meta.url),'utf8')+await readFile(new URL('../migrations/0002_login_attempts.sql',import.meta.url),'utf8');
env.VUON_DB=new MockD1(schema);
async function loginCookie(){const response=await worker.fetch(post(env.SITE_PASSWORD,{'CF-Connecting-IP':crypto.randomUUID()}),env);return response.headers.get('set-cookie').split(';')[0]}
const api=(path,{method='GET',cookie,auth,body}={})=>worker.fetch(request(path,{method,headers:{Cookie:cookie,'X-Sync-Auth':auth||'',...(body?{Origin:origin,'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),{...env,VUON_DB:api.db});
test('anonymous gets login, no application code and no protected assets',async()=>{const r=await worker.fetch(request(),env);assert.equal(r.status,200);const html=await r.text();assert.ok(html.includes('Mật khẩu vào vườn'));assert.ok(!html.includes('src="app.js"'));assert.ok(!html.includes(env.SITE_PASSWORD));for(const p of ['/app.js','/content.js','/style.css','/icon.svg','/icon-192.png','/icon-512.png','/apple-touch-icon.png','/manifest.webmanifest','/state.js','/art.js','/activities.js','/quests.js','/creative.js','/island-builder.js','/island-scene.js','/island-ui.js','/workshop.js','/workshop-ui.js','/speech.js','/scratchpad.js','/sync.js','/qr-svg.js','/bunny-tutor.js','/family-coop.js']){const r=await worker.fetch(request(p),env);assert.equal(r.status,401);assert.match(r.headers.get('Cache-Control'),/no-store/)}});
test('correct password issues secure signed cookie; wrong password cannot unlock',async()=>{const bad=await worker.fetch(post('wrong'),env);assert.equal(bad.status,401);assert.equal(bad.headers.get('set-cookie'),null);const login=await worker.fetch(post(env.SITE_PASSWORD),env);assert.equal(login.status,303);const cookie=login.headers.get('set-cookie');for(const flag of ['Secure','HttpOnly','SameSite=Lax'])assert.ok(cookie.includes(flag));const auth=cookie.split(';')[0];for(const path of ['/','/app.js','/content.js'])assert.equal((await worker.fetch(request(path,{headers:{Cookie:auth}}),env)).status,200);const changed=auth.slice(0,-1)+(auth.endsWith('a')?'b':'a');assert.equal((await worker.fetch(request('/app.js',{headers:{Cookie:changed}}),env)).status,401);assert.equal((await worker.fetch(request('/app.js',{headers:{Cookie:auth}}),{...env,SITE_PASSWORD:'rotated'})).status,401)});
test('expired tokens and requests from other origins rejected; logout clears cookie',async()=>{assert.equal((await worker.fetch(post(env.SITE_PASSWORD,{Origin:'https://evil.example'}),env)).status,403);assert.equal((await worker.fetch(request('/app.js',{headers:{Cookie:'__Host-vuon_session=1000000000.'+'a'.repeat(32)+'.'+'b'.repeat(64)}}),env)).status,401);const r=await worker.fetch(request('/logout',{method:'POST',headers:{Origin:origin}}),env);assert.equal(r.status,303);assert.match(r.headers.get('set-cookie'),/Max-Age=0/);assert.equal((await worker.fetch(request(),{})).status,503)});
test('repeated wrong guesses throttled per platform IP; large bodies refused',async()=>{for(let i=0;i<5;i++)assert.equal((await worker.fetch(post('wrong',{'CF-Connecting-IP':'192.0.2.1'}),env)).status,401);const r=await worker.fetch(post('wrong',{'CF-Connecting-IP':'192.0.2.1'}),env);assert.equal(r.status,429);assert.ok(r.headers.get('Retry-After'));assert.equal((await worker.fetch(post('x'.repeat(1200)),env)).status,413)});

test('D1 vault compare-and-swap keeps three immutable revisions and rolls back a failed batch',async()=>{
 api.db=new MockD1(schema);const cookie=await loginCookie(),auth='a'.repeat(64),syncId='b'.repeat(24);
 const put=async(baseRevision,tag)=>api('/api/sync',{method:'PUT',cookie,auth,body:{syncId,baseRevision,formatVersion:1,iv:'aXY=',ciphertext:Buffer.from(tag).toString('base64')}});
 let response=await put(0,'one');assert.equal(response.status,200);assert.equal((await response.json()).revision,1);
 response=await put(1,'two-a');assert.equal((await response.json()).revision,2);
 response=await put(1,'two-b');assert.equal(response.status,409);assert.equal((await response.json()).currentRevision,2);
 await put(2,'three');await put(3,'four');
 response=await api(`/api/sync/history?syncId=${syncId}`,{cookie,auth});assert.deepEqual((await response.json()).history.map(x=>x.revision),[4,3,2]);
 response=await api(`/api/sync?syncId=${syncId}`,{cookie,auth:'c'.repeat(64)});assert.equal(response.status,403);
 api.db.failBatchAt=1;await assert.rejects(()=>put(4,'must-rollback'),/injected batch failure/);
 response=await api(`/api/sync?syncId=${syncId}`,{cookie,auth});assert.equal((await response.json()).revision,4);
});

test('postcards enforce the strict allowlist and expiry',async()=>{
 api.db=new MockD1(schema);const cookie=await loginCookie(),payload={version:1,world:{id:'world-1',voxels:{'1,2,0':{material:'grass',color:0}},objects:[],links:{},nextId:1,camera:{zoom:1,rotation:0,panX:0,panY:0}}};
 let response=await api('/api/postcards',{method:'POST',cookie,body:payload});assert.equal(response.status,201);const created=await response.json();assert.match(created.code,/^\d{6}$/);
 response=await api('/api/postcards?code='+created.code,{cookie});assert.equal(response.status,200);assert.deepEqual((await response.json()).payload,payload);
 response=await api('/api/postcards',{method:'POST',cookie,body:{...payload,childName:'free text'}});assert.equal(response.status,400);
 response=await api('/api/postcards',{method:'POST',cookie,body:{...payload,world:{...payload.world,voxels:{'99,2,0':{material:'grass',color:0}}}}});assert.equal(response.status,400);
 response=await api('/api/postcards',{method:'POST',cookie,body:{...payload,world:{...payload.world,objects:[{id:'o1',kind:'script',x:1,y:1,z:0,rotation:0,color:0,setting:0}],nextId:2}}});assert.equal(response.status,400);
 api.db.sqlite.prepare('UPDATE postcards SET expires_at=0 WHERE code=?').run(created.code);
 response=await api('/api/postcards?code='+created.code,{cookie});assert.equal(response.status,404);
});
test('one durable budget serializes concurrent login across Worker instances and fails closed',async()=>{
 const second=(await import('data:text/javascript;base64,'+Buffer.from(source+'\n// second isolate').toString('base64'))).default;
 const db=new MockD1(schema),e={...env,VUON_DB:db},ip='192.0.2.87';
 const results=await Promise.all(Array.from({length:20},(_,i)=>(i%2?worker:second).fetch(post('wrong',{'CF-Connecting-IP':ip}),e)));
 assert.equal(results.filter(r=>r.status===401).length,5);assert.equal(results.filter(r=>r.status===429).length,15);
 assert.equal((await worker.fetch(post(env.SITE_PASSWORD,{'CF-Connecting-IP':ip}),e)).status,429);
 assert.equal((await worker.fetch(post(env.SITE_PASSWORD,{'CF-Connecting-IP':'192.0.2.88'}),e)).status,303);
 db.sqlite.exec('UPDATE login_attempts SET expires_at=0');assert.equal((await second.fetch(post(env.SITE_PASSWORD,{'CF-Connecting-IP':ip}),e)).status,303);
 assert.equal((await worker.fetch(post('wrong'),{...env,VUON_DB:null})).status,503);
 assert.equal((await worker.fetch(post('wrong'),{...env,VUON_DB:{prepare(){throw Error('offline')}}})).status,503);
 assert.ok(db.sqlite.prepare('SELECT bucket FROM login_attempts').all().every(r=>/^[a-f0-9]{64}$/.test(r.bucket)));
 const unknown=new MockD1(schema);for(let i=0;i<5;i++)assert.equal((await worker.fetch(post('wrong'),{...e,VUON_DB:unknown})).status,401);
 assert.equal((await worker.fetch(post('wrong'),{...e,VUON_DB:unknown})).status,429);
});
