const COOKIE='__Host-vuon_session';

const encoder=new TextEncoder();
async function digest(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)))}
async function digestHex(value){return Array.from(await digest(value),x=>x.toString(16).padStart(2,'0')).join('')}
async function equal(a,b){const x=await digest(a),y=await digest(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
function response(body,status=200,headers={}){return new Response(body,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...headers}})}
function json(data,status=200){return response(JSON.stringify(data),status,{'Content-Type':'application/json; charset=utf-8'})}
// Reserve against D1's primary, not isolate memory. The global budget bounds
// rotating-IP traffic and the number of IP buckets created in each window.
async function admitWrite(request,env){
 if(!env.VUON_DB)return json({error:'D1 chưa được cấu hình.'},503);
 const db=env.VUON_DB,now=Date.now();
 const limited=seconds=>response(JSON.stringify({error:'Đã đến giới hạn sao lưu/chia sẻ. Hãy giữ bản trên máy và thử lại sau.'}),429,{'Content-Type':'application/json; charset=utf-8','Retry-After':String(seconds)});
 async function reserve(bucket,limit,window){
  const row=await db.prepare(`INSERT INTO api_write_limits(bucket,count,expires_at) VALUES (?,1,?)
   ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN api_write_limits.expires_at<=? THEN 1 ELSE api_write_limits.count+1 END,
   expires_at=CASE WHEN api_write_limits.expires_at<=? THEN excluded.expires_at ELSE api_write_limits.expires_at END
   WHERE api_write_limits.expires_at<=? OR api_write_limits.count<? RETURNING expires_at`).bind(bucket,now+window,now,now,now,limit).first();
  if(row)return null;
  const blocked=await db.prepare('SELECT expires_at FROM api_write_limits WHERE bucket=?').bind(bucket).first();
  return limited(Math.max(1,Math.ceil(((blocked?.expires_at||now+window)-now)/1000)));
 }
 try{
  const global=await reserve('global',300,3600000);if(global)return global;
  const ip=await digestHex('public-write|'+(request.headers.get('CF-Connecting-IP')||'unknown'));
  const client=await reserve('ip:'+ip,30,600000);if(client)return client;
  if(!await db.prepare('SELECT id FROM api_storage_quota WHERE id=1').first())throw Error('missing quota');
  await db.prepare('DELETE FROM api_write_limits WHERE bucket IN (SELECT bucket FROM api_write_limits WHERE expires_at<=? LIMIT 100)').bind(now).run();
  // Expired cards release capacity; live backups are never evicted automatically.
  await db.prepare('DELETE FROM postcards WHERE code IN (SELECT code FROM postcards WHERE expires_at<=? LIMIT 20)').bind(Math.floor(now/1000)).run();
 }catch{return json({error:'Chưa kiểm tra được hạn mức sao lưu/chia sẻ. Hãy thử lại sau.'},503)}
 return null;
}
async function guardedWrite(request,env,handler){
 const rejected=await admitWrite(request,env);if(rejected)return rejected;
 try{return await handler()}catch(error){
  if(String(error?.message).includes('storage_quota_exceeded'))return json({error:'Kho sao lưu đã đầy. Tiến độ trên máy vẫn được giữ; hãy xuất tệp để lưu và thử lại sau.'},507);
  return json({error:'Chưa lưu được lên đám mây. Hãy giữ bản trên máy và thử lại sau.'},503);
 }
}
const syncIdOK=value=>/^[a-f0-9]{24}$/.test(value||'');
const authOK=value=>/^[a-f0-9]{64}$/.test(value||'');
async function readJSON(request,max=512*1024){const declared=Number(request.headers.get('Content-Length')||0);if(declared>max)throw Object.assign(Error('too_large'),{status:413});const reader=request.body?.getReader();let size=0,chunks=[];if(reader)while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw Object.assign(Error('too_large'),{status:413})}chunks.push(value)}const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}try{return JSON.parse(new TextDecoder().decode(bytes))}catch{throw Object.assign(Error('invalid_json'),{status:400})}}
const exactKeys=(object,allowed)=>object&&typeof object==='object'&&!Array.isArray(object)&&Object.keys(object).every(k=>allowed.includes(k));
const POSTCARD_MATERIALS=new Set(['grass','soil','stone','wood','brick','water']);
const POSTCARD_KINDS=new Map([['tree',1],['flower',1],['flag',1],['door',1],['window',1],['fence',1],['table',1],['chair',1],['lamp',1],['gift',1],['cloud',1],['sign',1],...['turtle-bay','firefly-forest','floating-market','cloud-bridge','wind-station','star-observatory'].map(id=>['gift-'+id,1]),...['dock','garden','market','rail','post','fair'].map(id=>['harbor-'+id,1]),['balloon',3],['rainbow',3],['mushroom',5],['portal',3],['spring',3],['robot',3]]);
const POSTCARD_TOYS=new Set(['balloon','rainbow','mushroom','portal','spring','robot']);
function validPostcardPayload(card){
 if(!exactKeys(card,['version','world'])||card.version!==1||!Object.hasOwn(card,'world'))return false;const w=card.world;
 if(!exactKeys(w,['id','voxels','objects','links','nextId','camera'])||!['id','voxels','objects','links','nextId','camera'].every(k=>Object.hasOwn(w,k))||!/^world-[123]$/.test(w.id)||!exactKeys(w.voxels,Object.keys(w.voxels||{}))||Object.keys(w.voxels).length>1536||!Array.isArray(w.objects)||w.objects.length>256||!exactKeys(w.links,Object.keys(w.links||{}))||!Number.isSafeInteger(w.nextId)||w.nextId<1||w.nextId>1e9)return false;
 const occupied=new Set();
 for(const [key,block] of Object.entries(w.voxels)){const p=key.split(',').map(Number);if(p.length!==3||p.some((n,i)=>!Number.isInteger(n)||n<0||n>=(i===2?6:16))||p.join(',')!==key||!exactKeys(block,['material','color'])||!['material','color'].every(k=>Object.hasOwn(block,k))||!POSTCARD_MATERIALS.has(block.material)||!Number.isInteger(block.color)||block.color<0||block.color>7)return false;occupied.add(key)}
 const ids=new Set(),objects=new Map();
 for(const object of w.objects){if(!exactKeys(object,['id','kind','x','y','z','rotation','color','setting','partnerId'])||!['id','kind','x','y','z','rotation','color','setting'].every(k=>Object.hasOwn(object,k))||!/^o[1-9]\d*$/.test(object.id)||Number(object.id.slice(1))>=w.nextId||ids.has(object.id)||!POSTCARD_KINDS.has(object.kind)||![object.x,object.y].every(n=>Number.isInteger(n)&&n>=0&&n<16)||!Number.isInteger(object.z)||object.z<0||object.z>=6||!Number.isInteger(object.rotation)||object.rotation<0||object.rotation>3||!Number.isInteger(object.color)||object.color<0||object.color>7||!Number.isInteger(object.setting)||object.setting<0||object.setting>=POSTCARD_KINDS.get(object.kind)||object.partnerId!==undefined&&typeof object.partnerId!=='string')return false;const key=`${object.x},${object.y},${object.z}`;if(occupied.has(key))return false;occupied.add(key);ids.add(object.id);objects.set(object.id,object)}
 for(const object of w.objects){if(object.kind==='portal'){const partner=objects.get(object.partnerId);if(!partner||partner.id===object.id||partner.kind!=='portal'||partner.partnerId!==object.id)return false}else if(object.partnerId!==undefined)return false}
 if(!Object.entries(w.links).every(([a,b])=>POSTCARD_TOYS.has(objects.get(a)?.kind)&&POSTCARD_TOYS.has(objects.get(b)?.kind)))return false;
 const c=w.camera;return exactKeys(c,['zoom','rotation','panX','panY'])&&['zoom','rotation','panX','panY'].every(k=>Object.hasOwn(c,k)&&Number.isFinite(c[k]))&&c.zoom>=.65&&c.zoom<=2.5&&Number.isInteger(c.rotation)&&c.rotation>=0&&c.rotation<4&&Math.abs(c.panX)<=800&&Math.abs(c.panY)<=800;
}
async function vaultAuthorized(row,request){const token=request.headers.get('X-Sync-Auth')||'';return authOK(token)&&row&&await equal(row.verifier_hash,await digestHex(token))}
async function syncAPI(request,env,url){if(!env.VUON_DB)return json({error:'D1 chưa được cấu hình.'},503);const db=env.VUON_DB,syncId=request.method==='GET'?url.searchParams.get('syncId'):null;
 if(request.method==='GET'){if(!syncIdOK(syncId))return json({error:'syncId không hợp lệ.'},400);const row=await db.prepare('SELECT verifier_hash, revision, updated_at, iv, ciphertext FROM vaults WHERE sync_id = ?1').bind(syncId).first();if(!row)return json({error:'Chưa có bản sao.'},404);if(!await vaultAuthorized(row,request))return json({error:'Mã Hộ Chiếu chưa đúng.'},403);if(url.pathname.endsWith('/history')){const result=await db.prepare('SELECT revision, updated_at FROM vault_history WHERE sync_id = ?1 ORDER BY revision DESC LIMIT 3').bind(syncId).all();return json({history:result.results||[]})}const revision=url.searchParams.get('revision');if(revision!==null){const n=Number(revision);if(!Number.isSafeInteger(n)||n<1)return json({error:'revision không hợp lệ.'},400);const item=await db.prepare('SELECT revision, updated_at, iv, ciphertext FROM vault_history WHERE sync_id = ?1 AND revision = ?2').bind(syncId,n).first();if(!item)return json({error:'Không còn bản chụp này.'},404);return json({...item,formatVersion:1})}return json({revision:row.revision,updatedAt:row.updated_at,iv:row.iv,ciphertext:row.ciphertext,formatVersion:1})}
 if(request.method!=='PUT')return json({error:'Method not allowed'},405);let body;try{body=await readJSON(request)}catch(error){return json({error:error.message==='too_large'?'Bản sao vượt 512 KB.':'JSON không hợp lệ.'},error.status||400)}const {baseRevision,iv,ciphertext,formatVersion=1}=body,id=body.syncId;if(!syncIdOK(id)||!Number.isSafeInteger(baseRevision)||baseRevision<0||formatVersion!==1||typeof iv!=='string'||iv.length>64||typeof ciphertext!=='string'||ciphertext.length>700000)return json({error:'Gói đồng bộ không hợp lệ.'},400);const token=request.headers.get('X-Sync-Auth')||'';if(!authOK(token))return json({error:'Mã xác thực không hợp lệ.'},403);const verifier=await digestHex(token),now=Math.floor(Date.now()/1000);
 if(baseRevision===0){const results=await db.batch([db.prepare('INSERT INTO vaults (sync_id,verifier_hash,revision,updated_at,iv,ciphertext) VALUES (?1,?2,1,?3,?4,?5) ON CONFLICT(sync_id) DO NOTHING RETURNING revision').bind(id,verifier,now,iv,ciphertext),db.prepare('INSERT INTO vault_history (sync_id,revision,updated_at,iv,ciphertext) SELECT sync_id,revision,updated_at,iv,ciphertext FROM vaults WHERE sync_id=?1 AND verifier_hash=?2 AND revision=1 ON CONFLICT(sync_id,revision) DO NOTHING').bind(id,verifier)]);if(results[0].results?.length===1)return json({revision:1,updatedAt:now});const row=await db.prepare('SELECT verifier_hash,revision,updated_at,iv,ciphertext FROM vaults WHERE sync_id=?1').bind(id).first();if(!await vaultAuthorized(row,request))return json({error:'Mã Hộ Chiếu chưa đúng.'},403);return json({currentRevision:row.revision,updatedAt:row.updated_at,iv:row.iv,ciphertext:row.ciphertext,formatVersion:1},409)}
 const row=await db.prepare('SELECT verifier_hash,revision,updated_at,iv,ciphertext FROM vaults WHERE sync_id=?1').bind(id).first();if(!row)return json({error:'Chưa có bản sao.'},404);if(!await vaultAuthorized(row,request))return json({error:'Mã Hộ Chiếu chưa đúng.'},403);const nextRevision=baseRevision+1,results=await db.batch([db.prepare('UPDATE vaults SET revision=revision+1,updated_at=?1,iv=?2,ciphertext=?3 WHERE sync_id=?4 AND revision=?5 RETURNING revision').bind(now,iv,ciphertext,id,baseRevision),db.prepare('INSERT INTO vault_history (sync_id,revision,updated_at,iv,ciphertext) SELECT sync_id,revision,updated_at,iv,ciphertext FROM vaults WHERE sync_id=?1 AND revision=?2 ON CONFLICT(sync_id,revision) DO NOTHING').bind(id,nextRevision),db.prepare('DELETE FROM vault_history WHERE sync_id=?1 AND revision<=?2-3').bind(id,nextRevision)]);if(results[0].results?.length===1)return json({revision:nextRevision,updatedAt:now});const current=await db.prepare('SELECT revision,updated_at,iv,ciphertext FROM vaults WHERE sync_id=?1').bind(id).first(),history=await db.prepare('SELECT revision,updated_at FROM vault_history WHERE sync_id=?1 ORDER BY revision DESC LIMIT 3').bind(id).all();return json({currentRevision:current.revision,updatedAt:current.updated_at,iv:current.iv,ciphertext:current.ciphertext,formatVersion:1,history:history.results||[]},409)
}
async function postcardsAPI(request,env,url){if(!env.VUON_DB)return json({error:'D1 chưa được cấu hình.'},503);const db=env.VUON_DB,now=Math.floor(Date.now()/1000);if(request.method==='GET'){const code=url.searchParams.get('code')||'';if(!/^\d{6}$/.test(code))return json({error:'Mã bưu thiếp không hợp lệ.'},400);const row=await db.prepare('SELECT payload,expires_at FROM postcards WHERE code=?1 AND expires_at>?2').bind(code,now).first();if(!row)return json({error:'Bưu thiếp không tồn tại hoặc đã hết hạn.'},404);return json({code,payload:JSON.parse(row.payload),expiresAt:row.expires_at})}if(request.method!=='POST')return json({error:'Method not allowed'},405);let payload;try{payload=await readJSON(request,256*1024)}catch(error){return json({error:'Bưu thiếp không hợp lệ.'},error.status||400)}if(!validPostcardPayload(payload))return json({error:'Bưu thiếp chứa trường không được phép.'},400);const expires=now+30*86400;for(let i=0;i<12;i++){const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0'),result=await db.prepare('INSERT INTO postcards(code,payload,expires_at) VALUES (?1,?2,?3) ON CONFLICT(code) DO NOTHING RETURNING code').bind(code,JSON.stringify(payload),expires).run();if(result.results?.length===1)return json({code,expiresAt:expires},201)}return json({error:'Chưa tạo được mã. Hãy thử lại.'},503)}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 // Old bookmarks and already-open clients can still reach these routes.
 // No password is read or session created; expire the obsolete site cookie.
 if(path==='/login'||path==='/logout'){
  if(!['GET','HEAD','POST'].includes(request.method))return response('Method not allowed',405,{Allow:'GET, HEAD, POST'});
  if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return response('Yêu cầu không hợp lệ.',403);
  return response(null,303,{Location:'/', 'Set-Cookie':`${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`});
 }
 const api=path.startsWith('/api/');
 if(!api&&request.method!=='GET'&&request.method!=='HEAD')return response('Method not allowed',405,{Allow:'GET, HEAD'});
 if(api&&!['GET','PUT','POST'].includes(request.method))return json({error:'Method not allowed'},405);
 if(api){
  if(['PUT','POST'].includes(request.method)&&request.headers.get('Origin')!==url.origin)return json({error:'Origin không hợp lệ.'},403);
  if(path==='/api/sync'||path==='/api/sync/history')return request.method==='PUT'?guardedWrite(request,env,()=>syncAPI(request,env,url)):syncAPI(request,env,url);
  if(path==='/api/postcards')return request.method==='POST'?guardedWrite(request,env,()=>postcardsAPI(request,env,url)):postcardsAPI(request,env,url);
  return json({error:'Không tìm thấy API.'},404);
 }
 const asset=ASSETS[path==='/'?'/index.html':path];if(!asset)return response('Không tìm thấy trang.',404);
 const body=asset.binary?Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0)):asset.body;
 return response(request.method==='HEAD'?null:body,200,{'Content-Type':asset.type});
}};
