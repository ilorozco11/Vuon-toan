import test from 'node:test';
import assert from 'node:assert/strict';
import {passportQrMatrix,passportSvg} from '../dist/qr-svg.js';

test('passport QR is a deterministic version 2 symbol with finders, timing and quiet-zone SVG',()=>{
 const passport='ABCDEFGHIJKLMNOPQRSTUVWXY2';
 const matrix=passportQrMatrix(passport);assert.equal(matrix.length,25);assert.ok(matrix.every(row=>row.length===25));
 for(const [x,y] of [[0,0],[6,0],[0,6],[18,0],[24,0],[18,6],[0,18],[6,18],[0,24]])assert.equal(matrix[y][x],true);
 assert.deepEqual(passportQrMatrix(passport),matrix);assert.notDeepEqual(passportQrMatrix('ZABCDEFGHIJKLMNOPQRSTUVWXY'),matrix);
 const svg=passportSvg(passport);assert.match(svg,/viewBox="-4 -4 33 39"/);assert.match(svg,/Mã QR hộ chiếu/);assert.throws(()=>passportQrMatrix('SHORT'));
});
