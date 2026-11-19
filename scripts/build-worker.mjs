import {readFile,writeFile,mkdir,readdir,rm} from 'node:fs/promises';
const assets={};const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webmanifest:'application/manifest+json',png:'image/png'};
for(const name of await readdir('dist')){const type=mime[name.split('.').pop()];if(!type)throw Error('Unsupported asset '+name);const binary=name.endsWith('.png'),content=await readFile('dist/'+name);assets['/'+name]={body:binary?content.toString('base64'):content.toString('utf8'),type,binary}}
await rm('build',{recursive:true,force:true});await mkdir('build/server',{recursive:true});await mkdir('build/.openai',{recursive:true});
const source='const ASSETS='+JSON.stringify(assets)+';\n'+await readFile('worker/gate.js','utf8');
await writeFile('build/server/index.js',source);await writeFile('build/.openai/hosting.json',await readFile('.openai/hosting.json'));
const module=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));if(typeof module.default?.fetch!=='function')throw Error('Invalid Worker export');console.log('Built protected Worker with '+Object.keys(assets).length+' embedded assets.');
