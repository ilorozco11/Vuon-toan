import test from 'node:test';
import assert from 'node:assert/strict';
import {createPassport,normalizePassport,deriveSyncKeys,encryptState,decryptState,exportableState} from '../dist/sync.js';
import {fresh,normalizeImport} from '../dist/state.js';

test('passport has 130 visible base32 bits and derives stable separated keys',async()=>{
 const passport=createPassport(bytes=>bytes.forEach((_,i)=>bytes[i]=i+1));
 assert.match(passport,/^[A-Z2-7]{4}(?:-[A-Z2-7]{4}){5}-[A-Z2-7]{2}$/);
 assert.equal(normalizePassport(passport).length,26);
 const a=await deriveSyncKeys(passport),b=await deriveSyncKeys(passport.toLowerCase());
 assert.equal(a.syncId,b.syncId);assert.equal(a.authToken,b.authToken);
 assert.match(a.syncId,/^[a-f0-9]{24}$/);assert.match(a.authToken,/^[a-f0-9]{64}$/);
 assert.notEqual(a.syncId,a.authToken.slice(0,24));
 assert.throws(()=>normalizePassport('short'));
});

test('vault encryption round-trips normalized progress, excludes active session and rejects tampering',async()=>{
 const state=fresh();state.days=['2026-11-18'];state.session={private:'unfinished'};state.sync={enabled:true,lastSyncedRevision:2};
 const keys=await deriveSyncKeys('ABCDEFGHIJKLMNOPQRSTUVWXY2');
 const envelope=await encryptState(state,keys.encKey),restored=await decryptState(envelope,keys.encKey,normalizeImport);
 assert.equal(restored.session,null);assert.deepEqual(restored.days,state.days);assert.equal(restored.version,14);
 assert.equal(exportableState(state).session,null);
 const bytes=Buffer.from(envelope.ciphertext,'base64');bytes[0]^=1;
 await assert.rejects(()=>decryptState({...envelope,ciphertext:bytes.toString('base64')},keys.encKey,normalizeImport),/Không giải mã/);
});
