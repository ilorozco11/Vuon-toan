import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {migrate,normalizeImport,validState} from '../dist/state.js';

const fixture=async name=>JSON.parse(await readFile(new URL(`fixtures/${name}`,import.meta.url),'utf8'));

test('all four release fixtures migrate to v11 without losing durable progress',async()=>{
 const empty=await fixture('v8-empty.json'),mid=await fixture('v8-mid-lesson.json'),built=await fixture('v8-island-workshop.json'),legacy=await fixture('v4-legacy-archive.json');
 for(const source of [empty,mid,built,legacy]){const upgraded=migrate(source);assert.equal(upgraded.version,12);assert.equal(validState(upgraded),true);assert.equal(normalizeImport(source).version,12)}
 assert.equal(migrate(mid).session.index,2);
 const upgraded=migrate(built);assert.equal(upgraded.workshop.pins,2);assert.equal(upgraded.workshop.run.status,'active');assert.equal(upgraded.workshop.run.cursor,1);assert.equal(Object.keys(upgraded.island.worlds[0].links).length,1);assert.equal(Object.keys(upgraded.island.worlds[0].voxels).length,1);
 const archived=migrate(legacy);assert.equal(archived.legacyIsland.sourceVersion,4);assert.equal(archived.legacyIsland.session.islandMission,'m02');assert.equal(archived.session,null);
});
