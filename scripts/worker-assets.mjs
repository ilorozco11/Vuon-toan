import {readFile,readdir} from 'node:fs/promises';
import {extname,join} from 'node:path';

const types = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
});
const assetSegment = /^[A-Za-z\d][A-Za-z\d._-]*$/;

export async function collectPublicAssets(directory) {
  const assets = Object.create(null);
  async function walk(folder, route) {
    const entries = await readdir(folder, {withFileTypes:true});
    for (const entry of entries.sort((a,b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
      const path = join(folder, entry.name);
      const key = route + '/' + entry.name;
      if (!assetSegment.test(entry.name) || entry.isSymbolicLink()) throw Error('Unsafe public asset ' + key);
      if (entry.isDirectory()) {
        await walk(path, key);
        continue;
      }
      if (!entry.isFile()) throw Error('Unsupported public asset ' + key);
      const extension = extname(entry.name);
      const type = types[extension];
      if (!type) throw Error('Unsupported public asset ' + key);
      const binary = extension === '.png';
      const content = await readFile(path);
      assets[key] = {body:content.toString(binary ? 'base64' : 'utf8'),type,binary};
    }
  }
  await walk(directory, '');
  return assets;
}
