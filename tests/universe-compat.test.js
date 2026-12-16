import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { CURRENT_VERSION, fresh, inspectStoredVersion, migrate, normalizeImport } from '../dist/state.js';
import { readLocalBackup } from '../dist/local-backup.js';
import { emptyUniverse } from '../dist/universe/schema.js';
import { previewUpgrade } from '../scripts/universe-preview.mjs';

test('P0: preview rehearses real historical fixtures and JSON; preserves original bytes and v16 save behavior', async () => {
  const fixtures = new URL('fixtures/', import.meta.url);
  const files = (await readdir(fixtures)).filter(name => name.endsWith('.json'));
  assert.ok(files.length >= 5);
  for (const name of files) {
    const raw = await readFile(new URL(name, fixtures), 'utf8');
    const local = previewUpgrade(raw);
    assert.equal(local.original, raw);
    assert.deepEqual(local.state, migrate(JSON.parse(raw)));
    assert.deepEqual(local.universe, emptyUniverse(local.state.island.activeWorldId));
    const backup = await readLocalBackup(new Blob([raw]));
    assert.deepEqual(previewUpgrade(JSON.stringify(backup), 'import').state, normalizeImport(backup));
  }
});

test('P0: legacy 37, stages, sync metadata and the Ga pilot cannot grant B37 or overwrite v16', () => {
  const current = fresh();
  current.results[37] = {best:5,last:5,attempts:2};
  current.quests['line:1:1'] = {best:6,last:6,attempts:1};
  current.storageRevision = 9;
  current.sync = {enabled:true,lastSyncedRevision:7};
  current.island.activeWorldId = 'world-3';
  const raw = JSON.stringify(current);
  const local = previewUpgrade(raw);
  assert.deepEqual(local.state, current);
  assert.deepEqual(local.universe, emptyUniverse('world-3'));
  assert.equal(CURRENT_VERSION, 16);
  assert.equal(Object.hasOwn(fresh(), 'universe'), false);
  const imported = previewUpgrade(raw, 'import');
  assert.deepEqual(imported.state.sync, fresh().sync);
  assert.equal(imported.state.storageRevision, 0);
  assert.deepEqual(imported.state.results, current.results);
  const future = JSON.stringify({...current, version:17, universe:local.universe});
  assert.equal(inspectStoredVersion(future).status, 'newer');
  for (const bad of [null, '{', future, JSON.stringify({...current, universe:{}}),
    JSON.stringify({...current,version:99}), JSON.stringify({...current,results:{85:current.results[37]}}),
    JSON.stringify({version:1,steps:[],assisted:false,complete:false}),
    JSON.stringify({...current,session:{nonsense:true}}),
    JSON.stringify({...current,extra:'á'.repeat(1_000_000)})]) {
    for (const mode of ['local','import']) assert.equal(previewUpgrade(bad, mode), null);
  }
});

test('P0: packaged Worker serves pilot, normal path, invalid flag and valid JS/MIME without changing entry scripts', async () => {
  const {default: worker} = await import('../build/server/index.js');
  const get = path => worker.fetch(new Request('https://garden.example/' + path), {});
  const home = await (await get('')).text();
  for (const query of ['?pilot=ga-gio','?pilot=bad','?view=camp']) assert.equal(await (await get(query)).text(), home);
  assert.match(home, /src="app.js"/);
  assert.doesNotMatch(await (await get('app.js')).text(), /universe\//);
  for (const file of ['registry','semester-plan','contracts','cargo','legacy','mission','schema']) {
    const response = await get('universe/' + file + '.js');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^text\/javascript/);
    assert.equal(await response.text(), await readFile(new URL('../dist/universe/' + file + '.js', import.meta.url), 'utf8'));
  }
});
