import test from 'node:test';import assert from 'node:assert/strict';import {acquireWriter} from '../dist/storage-writer.js';
test('only one tab owns a writer, release permits takeover and unsupported/rejected locks stay read-only',async()=>{
 let held=false;const locks={async request(name,options,callback){if(held)return callback(null);held=true;try{await callback({name})}finally{held=false}}};
 const a=await acquireWriter(locks),b=await acquireWriter(locks);assert.equal(a.owned,true);assert.equal(b.owned,false);assert.equal(b.reason,'other_writer');
 a.release();await Promise.resolve();const c=await acquireWriter(locks);assert.equal(c.owned,true);c.release();
 assert.equal((await acquireWriter({})).reason,'unsupported_lock');assert.equal((await acquireWriter({request:async()=>{throw Error('denied')}})).owned,false);
});
