import {readFile} from 'node:fs/promises';

// Run npm run build and npm test first. Secrets belong in Cloudflare, not Git.
const config = JSON.parse(await readFile(new URL('../cloudflare.deploy.json', import.meta.url), 'utf8'));
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) throw Error('Set CLOUDFLARE_API_TOKEN in your shell or CI secret store.');
const source = await readFile(new URL('../build/server/index.js', import.meta.url), 'utf8');
const base = `https://api.cloudflare.com/client/v4/accounts/${config.account_id}`;
async function request(path, method = 'GET', body) {
  const headers = {Authorization: `Bearer ${token}`};
  if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch(base + path, {method, headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined});
  const result = await response.json();
  if (!response.ok || !result.success) {
    // Do not log bodies or bindings, which may contain credentials.
    throw Error(`Cloudflare ${method} ${path}: HTTP ${response.status}; codes ${(result.errors || []).map(e => e.code).join(',')}`);
  }
  return result.result;
}
const path = `/workers/scripts/${encodeURIComponent(config.script_name)}`;
const settings = await request(path + '/settings');
const existing = new Set((settings.bindings || []).filter(b => b.type === 'secret_text').map(b => b.name));
for (const name of ['SITE_PASSWORD', 'SESSION_SECRET']) {
  if (!existing.has(name)) throw Error(`Configure ${name} as a Worker secret before deploying.`);
}
const d1 = (settings.bindings || []).find(b => b.type === 'd1' && b.name === 'VUON_DB');
if (!d1) throw Error('Bind a Cloudflare D1 database as VUON_DB and apply migrations before deploying.');
const migration = await request(`/d1/database/${encodeURIComponent(d1.id)}/query`, 'POST', {sql: "SELECT name FROM sqlite_master WHERE type='table' AND name='login_attempts'"});
if (!migration[0]?.results?.length) throw Error('Apply migrations/0002_login_attempts.sql before deploying the login limiter.');
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify(config.metadata)], {type: 'application/json'}));
form.append('worker.js', new Blob([source], {type: 'application/javascript+module'}), 'worker.js');
const deployed = await request(path, 'PUT', form);
await request(path + '/subdomain', 'POST', {enabled: config.workers_dev, previews_enabled: config.previews_enabled});
console.log(JSON.stringify({worker: config.script_name, account: config.account_id, deployment_id: deployed.deployment_id}));
