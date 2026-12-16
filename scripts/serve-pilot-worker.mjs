// Local release rehearsal. The browser only sees the packaged Worker and an
// empty environment: no cloud binding and no way to write through this server.
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {collectPublicAssets} from './worker-assets.mjs';
import worker from '../build/server/index.js';

const bytes=await readFile('build/server/index.js');
const origin='http://127.0.0.1';
const assets=await collectPublicAssets('dist');
const lengths={};
for (const [path,entry] of Object.entries(assets)) {
  const r=await worker.fetch(new Request(origin+path),{});
  const data=Buffer.from(await r.arrayBuffer());
  if(r.status!==200 || r.headers.get('Content-Type')!==entry.type ||
     !data.equals(await readFile('dist'+path))) throw Error('Worker asset mismatch: '+path);
  const group=path.startsWith('/universe/') ? path.split('/').slice(0,-1).join('/') : '/';
  lengths[group]=(lengths[group]??0)+gzipSync(data).length;
}
const sha256=createHash('sha256').update(bytes).digest('hex');
const server=createServer(async(req,res)=>{
  try {
    const request=new Request(origin+req.url);
    const url=new URL(request.url);
    if(req.method!=='GET' || url.origin!==origin || url.pathname.startsWith('/api/')) {
      res.writeHead(403).end();return;
    }
    const r=await worker.fetch(request,{});
    const body=Buffer.from(await r.arrayBuffer());
    if (req.headers['accept-encoding']?.includes('gzip')) {
      res.writeHead(r.status,{...Object.fromEntries(r.headers),'Content-Encoding':'gzip'});
      res.end(gzipSync(body));
    } else {
      res.writeHead(r.status,Object.fromEntries(r.headers));
      res.end(body);
    }
  } catch {
    res.writeHead(500).end();
  }
});
server.listen(0,'127.0.0.1',()=>console.log(JSON.stringify({
  url:origin+':'+server.address().port,sha256,workerGzip:gzipSync(bytes).length,
  assets:Object.keys(assets).length,assetGzip:lengths,
})));
