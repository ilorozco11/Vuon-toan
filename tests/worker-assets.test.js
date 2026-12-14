import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,mkdir,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collectPublicAssets} from '../scripts/worker-assets.mjs';

async function inDirectory(run) {
  const root=await mkdtemp(join(tmpdir(),'vuon-public-assets-'));
  try { await run(root); } finally { await rm(root,{recursive:true,force:true}); }
}

test('collects nested CSS and UTF-8 scripts, preserves binary PNG and sorts routes', async () => inDirectory(async root => {
  await mkdir(join(root,'styles','island'),{recursive:true});
  await writeFile(join(root,'z.png'),Uint8Array.of(137,80,78,71,255));
  await writeFile(join(root,'styles','island','hud.css'),'.đảo {color: red}');
  await writeFile(join(root,'app.js'),'export const đảo = 1;');
  const assets=await collectPublicAssets(root);
  assert.deepEqual(Object.keys(assets),['/app.js','/styles/island/hud.css','/z.png']);
  assert.deepEqual(assets['/styles/island/hud.css'],{body:'.đảo {color: red}',type:'text/css; charset=utf-8',binary:false});
  assert.deepEqual(assets['/app.js'],{body:'export const đảo = 1;',type:'text/javascript; charset=utf-8',binary:false});
  assert.deepEqual(Array.from(Buffer.from(assets['/z.png'].body,'base64')),[137,80,78,71,255]);
}));

test('rejects authoring-only assets and does not follow links into private files', async () => inDirectory(async root => {
  const file=join(root,'scene.glb');
  await writeFile(file,'not a runtime asset');
  await assert.rejects(collectPublicAssets(root), /Unsupported public asset \/scene\.glb/);
  await rm(file);
  await symlink(join(root,'missing'),join(root,'link.js'));
  await assert.rejects(collectPublicAssets(root), /Unsafe public asset \/link\.js/);
}));
