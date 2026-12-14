const encoder=new TextEncoder(),decoder=new TextDecoder(),ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const HKDF_SALT=encoder.encode('vuon-toan-sync-v1');

const bytesToHex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const base64=bytes=>{let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary)};
const unbase64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));

export function normalizePassport(value){const clean=String(value||'').toUpperCase().replace(/[^A-Z2-7]/g,'');if(clean.length!==26)throw Error('Mã Hộ Chiếu cần đủ 26 ký tự.');return clean}
export function formatPassport(value){return normalizePassport(value).match(/.{1,4}/g).join('-')}
export function createPassport(random=crypto.getRandomValues.bind(crypto)){
  const bytes=new Uint8Array(17);random(bytes);let bits=0,value=0,out='';
  for(const byte of bytes){value=(value<<8)|byte;bits+=8;while(bits>=5&&out.length<26){out+=ALPHABET[(value>>>(bits-5))&31];bits-=5}}
  return formatPassport(out.padEnd(26,'A'));
}
async function hkdf(passport,info,length){const key=await crypto.subtle.importKey('raw',encoder.encode(normalizePassport(passport)),'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:HKDF_SALT,info:encoder.encode(info)},key,length*8))}
export async function deriveSyncKeys(passport){
  const [id,auth,aes]=await Promise.all([hkdf(passport,'vt-sync-id-v1',12),hkdf(passport,'vt-sync-auth-v1',32),hkdf(passport,'vt-sync-aes-v1',32)]);
  return {syncId:bytesToHex(id),authToken:bytesToHex(auth),encKey:await crypto.subtle.importKey('raw',aes,{name:'AES-GCM'},false,['encrypt','decrypt'])};
}
export function exportableState(state){const copy=structuredClone(state);copy.session=null;if(copy.sync)copy.sync={enabled:!!copy.sync.enabled,lastSyncedRevision:Number(copy.sync.lastSyncedRevision)||0};return copy}
export async function encryptState(state,encKey){const iv=crypto.getRandomValues(new Uint8Array(12)),plain=encoder.encode(JSON.stringify({formatVersion:1,state:exportableState(state)})),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode('vuon-toan-vault-v1')},encKey,plain));return {formatVersion:1,iv:base64(iv),ciphertext:base64(cipher)}}
export async function decryptState(envelope,encKey,normalize){if(!envelope||envelope.formatVersion!==1)throw Error('Bản sao đám mây không được hỗ trợ.');try{const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unbase64(envelope.iv),additionalData:encoder.encode('vuon-toan-vault-v1')},encKey,unbase64(envelope.ciphertext)),payload=JSON.parse(decoder.decode(plain));if(payload.formatVersion!==1)throw Error();return normalize(payload.state)}catch{throw Error('Không giải mã được bản sao. Mã Hộ Chiếu có thể chưa đúng hoặc dữ liệu đã hỏng.')}}

const positiveRevision=value=>Number.isSafeInteger(value)&&value>0;
const invalidReceipt=()=>Error('Phản hồi đám mây không hợp lệ. Hãy kiểm tra lịch sử trước khi thử lại.');

async function api(path,{method='GET',authToken,body}={}){
 const response=await fetch(path,{
  method,headers:{'X-Sync-Auth':authToken,...(body?{'Content-Type':'application/json'}:{})},
  body:body?JSON.stringify(body):undefined,cache:'no-store'
 });
 const data=await response.json().catch(()=>null);
 // Only the HTTP status, never a field in an untrusted body, decides conflicts.
 if(method==='PUT'&&response.status===409){
  if(!positiveRevision(data?.currentRevision))throw invalidReceipt();
  return {conflict:true,currentRevision:data.currentRevision};
 }
 if(!response.ok)throw Error(data?.error||`Không kết nối được đám mây (${response.status}).`);
 if(response.status!==200||!data||typeof data!=='object'||Array.isArray(data)||data.conflict)throw invalidReceipt();
 return data;
}

export async function pullVault(passport,revision=null){
 const keys=await deriveSyncKeys(passport),query=new URLSearchParams({syncId:keys.syncId});
 if(revision!==null)query.set('revision',String(revision));
 const data=await api('/api/sync?'+query,{authToken:keys.authToken});
 if(!positiveRevision(data.revision)||revision!==null&&data.revision!==revision)throw invalidReceipt();
 return {...data,keys};
}

export async function pushVault(passport,state,baseRevision=0){
 if(!Number.isSafeInteger(baseRevision)||baseRevision<0||baseRevision===Number.MAX_SAFE_INTEGER)throw invalidReceipt();
 const keys=await deriveSyncKeys(passport),envelope=await encryptState(state,keys.encKey);
 const body={syncId:keys.syncId,baseRevision,...envelope};
 if(new Blob([JSON.stringify(body)]).size>512*1024)throw Error('Bản sao lớn hơn 512 KB. Hãy xuất tệp JSON trên máy để giữ trọn công trình.');
 const data=await api('/api/sync',{method:'PUT',authToken:keys.authToken,body});
 if(!data.conflict&&data.revision!==baseRevision+1)throw invalidReceipt();
 return {...data,keys,envelope};
}
export async function vaultHistory(passport){const keys=await deriveSyncKeys(passport);return {...await api('/api/sync/history?syncId='+keys.syncId,{authToken:keys.authToken}),keys}}
