import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Miniflare} from 'miniflare';
test('login reservations work inside workerd with the real D1 binding',async()=>{
 // The pinned local workerd supports through 2026-08-06. Production retains its date.
 const mf=new Miniflare({modules:true,scriptPath:'build/server/index.js',compatibilityDate:'2026-08-06',bindings:{SITE_PASSWORD:'test-only',SESSION_SECRET:'runtime-test-only'},d1Databases:['VUON_DB']});
 try{
  const db=await mf.getD1Database('VUON_DB');const sql=await readFile('migrations/0002_login_attempts.sql','utf8');
  for(const statement of sql.replace(/--[^\n]*/g,'').split(';').filter(s=>s.trim()))await db.prepare(statement).run();
  const request=()=>mf.dispatchFetch('http://local.test/login',{method:'POST',headers:{Origin:'http://local.test','CF-Connecting-IP':'192.0.2.42'},body:'password=wrong'});
  const results=await Promise.all(Array.from({length:20},request));assert.equal(results.filter(r=>r.status===401).length,5);assert.equal(results.filter(r=>r.status===429).length,15);
  assert.equal((await request()).status,429);
  await db.prepare('UPDATE login_attempts SET expires_at=0').run();assert.equal((await request()).status,401);
 }finally{await mf.dispose()}
});
