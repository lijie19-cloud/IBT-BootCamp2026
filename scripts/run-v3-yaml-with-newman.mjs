// Converts the Postman v3 YAML collection into a temporary v2.1 JSON collection and runs it with Newman.
import { readdirSync, readFileSync, writeFileSync, statSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const YAML = { parse: (text) => require('js-yaml').load(text) };
const newman = require('newman');

const root = resolve(process.argv[2]);
const envFile = resolve(process.argv[3]);
const outDir = mkdtempSync(join(tmpdir(), 'addis-newman-'));
const read = (f) => YAML.parse(readFileSync(f, 'utf8'));

const evt = (scripts = []) => scripts.map((s) => ({
  listen: s.type.includes('before') ? 'prerequest' : 'test',
  script: { type: 'text/javascript', exec: s.code.split('\n') },
}));
const authOf = (a) => {
  if (!a) return undefined;
  if (a.type === 'noauth') return { type: 'noauth' };
  return { type: a.type, [a.type]: (a.credentials || []).map((c) => ({ key: c.key, value: c.value, type: 'string' })) };
};

function toItem(file) {
  const r = read(file);
  const name = r.name || file.split(/[\\/]/).pop().replace('.request.yaml', '');
  let rawUrl = r.url;
  for (const v of r.pathVariables || []) rawUrl = rawUrl.replace(':' + v.key, v.value);
  const hdrs = Array.isArray(r.headers) ? r.headers : Object.entries(r.headers || {}).map(([key, value]) => ({ key, value }));
  const [base, qs] = rawUrl.split('?');
  const segs = base.replace('{{baseUrl}}', '').split('/').filter(Boolean);
  const request = {
    method: r.method,
    header: hdrs,
    url: rawUrl,
    auth: authOf(r.auth),
  };
  if (r.body?.type === 'json') request.body = { mode: 'raw', raw: r.body.content, options: { raw: { language: 'json' } } };
  if (r.body?.type === 'formdata') request.body = { mode: 'formdata', formdata: r.body.content.map((c) => c.type === 'file'
    ? { key: c.key, type: 'file', src: resolve(root, '..', '..', '..', 'addis-eats-api', 'fixtures', 'sample.png') }
    : { key: c.key, type: 'text', value: c.value }) };
  void qs;
  return { name, order: r.order ?? 0, request, event: evt(r.scripts) };
}

function toFolder(dir) {
  const items = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (e === '.resources') continue;
    if (statSync(p).isDirectory()) items.push({ ...toFolder(p), order: (() => { try { return read(join(p, '.resources', 'definition.yaml')).order ?? 0; } catch { return 0; } })() });
    else if (e.endsWith('.request.yaml')) items.push(toItem(p));
  }
  items.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return { name: dir.split(/[\\/]/).pop(), item: items.map(({ order, ...rest }) => rest) };
}

const def = read(join(root, '.resources', 'definition.yaml'));
const top = toFolder(root);
const collection = {
  info: { name: def.name, schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  auth: authOf(def.auth),
  event: evt(def.scripts),
  item: top.item,
};
const env = read(envFile);
// Node 24 + Newman 5 can fail DNS lookups for "localhost"; use the loopback IP for CLI runs only.
const environment = { name: env.name, values: env.values.map((v) => ({ key: v.key, value: v.key === 'baseUrl' ? String(v.value).replace('localhost', process.env.NEWMAN_HOST || '[::1]') : v.value, enabled: v.enabled })) };
writeFileSync(join(outDir, 'collection.json'), JSON.stringify(collection, null, 2));

newman.run({
  collection, environment, delayRequest: 150, reporters: ['cli', 'json'],
  reporter: { json: { export: join(outDir, 'report.json') } },
}, (err, summary) => {
  if (err) { console.error(err); process.exit(2); }
  const s = summary.run.stats;
  console.log(`\nSUMMARY requests=${s.requests.total} failedRequests=${s.requests.failed} assertions=${s.assertions.total} failedAssertions=${s.assertions.failed}`);
  for (const f of summary.run.failures) console.log(`FAIL | ${f.source?.name} | ${f.error?.test || f.error?.name} | ${f.error?.message}`);
  console.log('report: ' + join(outDir, 'report.json'));
});
