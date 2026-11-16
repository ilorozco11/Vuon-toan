const COOKIE='__Host-vuon_session';
const TTL=12*60*60;
const attempts=new Map();
const encoder=new TextEncoder();
async function digest(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)))}
async function equal(a,b){const x=await digest(a),y=await digest(b);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
async function sign(value,env){const key=await crypto.subtle.importKey('raw',encoder.encode(env.SESSION_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(value+'|'+env.SITE_PASSWORD)));return Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')}
function cookieValue(request){const cookies=request.headers.get('Cookie')||'';return cookies.split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||''}
async function authorized(request,env){const token=cookieValue(request);const parts=token.split('.');if(parts.length!==3)return false;const [expires,nonce,signature]=parts;if(!/^\d{10}$/.test(expires)||!/^\w{32}$/.test(nonce)||!/^[a-f0-9]{64}$/.test(signature))return false;const exp=Number(expires),now=Math.floor(Date.now()/1000);if(exp<=now||exp>now+TTL)return false;return equal(signature,await sign(expires+'.'+nonce,env))}
function response(body,status=200,headers={}){return new Response(body,{status,headers:{'Cache-Control':'private, no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin',...headers}})}
function login(message='',status=200,extra={}){return response(`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#fff2df"><title>Mở cửa Vườn Toán</title><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px;background-color:#fff2df;background-image:radial-gradient(#302a2110 1px,transparent 1px);background-size:18px 18px;color:#211e19;font:600 20px 'Nunito',system-ui,sans-serif}main{width:100%;max-width:560px;background:#fffdf8;border:2px solid #211e19;border-radius:23px;padding:34px;box-shadow:5px 5px 0 #211e19;text-align:center}.rabbit{font-size:64px}small{font-size:18px;letter-spacing:0;color:#655b4b;font-weight:900}h1{font-size:32px;line-height:1.3;letter-spacing:-.7px;font-weight:900;margin:15px 0}p{font-size:20px;line-height:1.65;color:#665f55}label{text-align:left;display:block;font-weight:900;font-size:20px;margin:24px 0 10px}input,button{font:inherit;width:100%;min-height:56px;border-radius:14px}input{border:2px solid #211e19;padding:12px;text-align:center;font-size:32px;letter-spacing:6px;background:white;box-shadow:2px 2px 0 #211e19}input:focus{outline:3px solid #eeae1d;outline-offset:3px}button{border:2px solid #211e19;background:#ffd94f;color:#211e19;font-weight:900;margin-top:18px;cursor:pointer;box-shadow:3px 4px 0 #211e19}button:active{transform:translate(2px,2px);box-shadow:1px 2px 0 #211e19}.error{background:#ffd8ca;border:2px solid #211e19;border-radius:12px;padding:12px;color:#692c20;font-size:20px;font-weight:800}.foot{font-size:18px;margin-bottom:0}@media(max-width:480px){body{padding:16px}main{padding:24px 18px}h1{font-size:32px}}input,button{line-height:1.5}button{padding:12px 16px}small{display:block;line-height:1.5}</style></head><body><main><div class="rabbit" aria-hidden="true">🐰🌱</div><small>Chào mừng đến Vườn Toán</small><h1>Mở cửa khu vườn,<br>cùng bé khám phá!</h1><p>Nhập mật khẩu được chia sẻ để bắt đầu học cùng Thỏ Bông.</p>${message?`<div class="error" role="alert">${message}</div>`:''}<form action="/login" method="post"><label for="password">Mật khẩu vào vườn</label><input type="password" id="password" name="password" inputmode="numeric" pattern="[0-9]*" enterkeyhint="go" autocapitalize="off" spellcheck="false" autocomplete="current-password" maxlength="128" required autofocus><button type="submit">Vào Vườn Toán →</button></form><p class="foot">Tiến độ học của bé vẫn được giữ trên thiết bị này.</p></main></body></html>`,status,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'",...extra})}
export default {async fetch(request,env){
 if(!env.SITE_PASSWORD||!env.SESSION_SECRET)return response('Trang đang được chuẩn bị. Vui lòng quay lại sau.',503,{'Content-Type':'text/plain; charset=utf-8'});
 const url=new URL(request.url),path=url.pathname;
 if(request.method==='POST'&&(path==='/login'||path==='/logout')){
  if(request.headers.get('Origin')!==url.origin)return response('Yêu cầu không hợp lệ.',403);
  if(path==='/logout')return response(null,303,{Location:'/', 'Set-Cookie':`${COOKIE}=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0`});
  const ip=request.headers.get('CF-Connecting-IP');const now=Date.now();
  const record=ip?attempts.get(ip):null;if(record&&record.until>now&&record.count>=5)return login('Bé đợi vài phút rồi thử lại nhé.',429,{'Retry-After':String(Math.ceil((record.until-now)/1000))});
  if(Number(request.headers.get('Content-Length')||0)>1024)return response('Yêu cầu quá lớn.',413);
  const reader=request.body?.getReader();let body='',size=0;if(reader){const decoder=new TextDecoder();while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();return response('Yêu cầu quá lớn.',413)}body+=decoder.decode(value,{stream:true})}body+=decoder.decode()}
  const password=new URLSearchParams(body).get('password')||'';
  if(!await equal(password,env.SITE_PASSWORD)){
   if(ip){if(attempts.size>=5000){for(const [k,r] of attempts)if(r.until<=now)attempts.delete(k);if(attempts.size>=5000)attempts.delete(attempts.keys().next().value)}attempts.set(ip,{count:record&&record.until>now?record.count+1:1,until:record&&record.until>now?record.until:now+600000})}
   return login('Mật khẩu chưa đúng. Hãy kiểm tra rồi nhập lại nhé.',401);
  }
  if(ip)attempts.delete(ip);
  const expires=String(Math.floor(now/1000)+TTL),nonce=crypto.randomUUID().replaceAll('-',''),payload=expires+'.'+nonce,token=payload+'.'+await sign(payload,env);
  return response(null,303,{Location:'/', 'Set-Cookie':`${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${TTL}`});
 }
 if(request.method!=='GET'&&request.method!=='HEAD')return response('Method not allowed',405,{Allow:'GET, HEAD, POST'});
 if(!await authorized(request,env)){if(path==='/'||path==='/index.html'||path==='/login')return login();return response('Vui lòng nhập mật khẩu tại trang chủ.',401,{'Content-Type':'text/plain; charset=utf-8'})}
 if(path==='/login')return response(null,303,{Location:'/'});
 const asset=ASSETS[path==='/'?'/index.html':path];if(!asset)return response('Không tìm thấy trang.',404);
 return response(request.method==='HEAD'?null:asset.body,200,{'Content-Type':asset.type});
}};
