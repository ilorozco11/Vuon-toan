import test from 'node:test';
import assert from 'node:assert/strict';
import {islandAsset, ISLAND_ASSETS, ISLAND_ASSET_ALIASES} from '../dist/island-assets.js';
import {DECOR, TOYS, COLORS} from '../dist/creative.js';

const minus = (a,b) => a.map((x,i)=>x-b[i]);
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];

test('the game can draw all saved decor, harbor rewards and toys, including after repainting',()=>{
  for(const id of [...DECOR.map(d=>d[0]), ...TOYS.map(t=>t.id)]) {
    assert.ok(islandAsset(id).length,id);
    for(let paint=1;paint<COLORS.length;paint++){
      const faces=islandAsset(id,{paint,variant:paint});
      assert.ok(faces.some(face=>face.color===COLORS[paint]),id+' paint '+paint);
    }
  }
  for(const [id,name] of Object.entries(ISLAND_ASSET_ALIASES))
    assert.equal(islandAsset(id),islandAsset(name),id);
  for(const id of ['constructor','__proto__','gift-bunny',null,{}]) assert.deepEqual(islandAsset(id),[]);
});

test('all island meshes have finite, convex, planar faces for WebGL triangle fans',()=>{
  for(const name of ISLAND_ASSETS)for(let variant=0;variant<4;variant++){
    const model=islandAsset(name,{variant});
    assert.ok(model.length>0 && model.length<=150,name);
    for(const {vertices:p,color} of model) {
      assert.match(color,/^#[0-9a-f]{6}$/i);
      assert.ok(p.length>=3);
      const n=cross(minus(p[1],p[0]),minus(p[2],p[0]));
      for(let i=0;i<p.length;i++){
        const a=p[i], b=p[(i+1)%p.length], c=p[(i+2)%p.length];
        assert.ok(a.length===3 && a.every(Number.isFinite) && a[1]>=-1e-8,name);
        assert.ok(dot(n,cross(minus(b,a),minus(c,a)))>0,'concave or degenerate: '+name);
        assert.ok(Math.abs(dot(n,minus(a,p[0])))<1e-9,'non-planar: '+name);
      }
    }
  }
});
test('assets are immutable, cached and deterministic; rabbit has distinct walk and blink poses',()=>{
  const bunny=islandAsset('bunny');
  assert.equal(bunny,islandAsset('bunny',{variant:4}));
  assert.equal(islandAsset('bunny',{variant:-1}),islandAsset('bunny',{variant:3}));
  assert.equal(new Set([0,1,2,3].map(variant=>JSON.stringify(islandAsset('bunny',{variant})))).size,4);
  assert.throws(()=>{bunny[0].vertices[0][0]=Infinity},TypeError);
  assert.throws(()=>bunny.pop(),TypeError);
});
