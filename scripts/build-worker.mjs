import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {collectPublicAssets} from './worker-assets.mjs';
import { checkUniverse } from './check-universe.mjs';

checkUniverse();
const assets=await collectPublicAssets('dist');
await rm('build',{recursive:true,force:true});await mkdir('build/server',{recursive:true});await mkdir('build/.openai',{recursive:true});
const source='const ASSETS='+JSON.stringify(assets)+';\n'+await readFile('worker/gate.js','utf8');
await writeFile('build/server/index.js',source);await writeFile('build/.openai/hosting.json',await readFile('.openai/hosting.json'));
const module=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));if(typeof module.default?.fetch!=='function')throw Error('Invalid Worker export');console.log('Built public Worker with '+Object.keys(assets).length+' embedded assets.');
