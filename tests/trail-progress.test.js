import test from 'node:test';
import assert from 'node:assert/strict';
import {trailProgressMarkup} from '../dist/trail-progress.js';
const s={fromIsland:true,phase:'practice',curriculum:{skill:'lengthcalc'},questions:Array(6),score:2};
test('world progress shows themed slots and pulses only the newest self-solved answer',()=>{
 const markup=trailProgressMarkup(s,true);
 assert.match(markup,/Ghép thêm một tấm ván/);assert.match(markup,/2 trên 6 câu tự làm đúng/);
 assert.equal((markup.match(/class="trail-task-token /g)||[]).length,6);
 assert.equal((markup.match(/ lit /g)||[]).length,2);
 assert.equal((markup.match(/fresh/g)||[]).length,1);
 assert.doesNotMatch(trailProgressMarkup(s),/fresh/);
 assert.match(trailProgressMarkup({...s,curriculum:{skill:'clock'}}),/Hải đăng/);
 assert.equal(trailProgressMarkup({...s,fromIsland:false}),'');
 assert.equal(trailProgressMarkup({...s,phase:'result'}),'');
});
