import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
const api = JSON.parse(await read('openapi.json'));
const collection = JSON.parse(await read('addis-eats.openapi.postman_collection.json'));
let count = 0;
for (const [path, methods] of Object.entries(api.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    if (!['get', 'post', 'patch', 'put', 'delete', 'head', 'options'].includes(method)) continue;
    assert.ok(op.tags?.length, 'Missing tag: ' + path);
    assert.ok(op.summary, 'Missing summary: ' + path);
    assert.ok(Object.keys(op.responses).some(code => Number(code) >= 400), 'Missing failure: ' + path);
    count++;
  }
}
assert.equal(collection.item.length, count);
for (const item of collection.item) {
  if (item.request.body?.mode === 'raw') {
    assert.ok(Object.keys(JSON.parse(item.request.body.raw)).length, 'Empty body: ' + item.name);
  }
}
const section = (await read('DESIGN.md')).split(/^## 7\..*$/m)[1] ?? '';
assert.equal(section.split(/^## /m)[0].trim(), '', 'Section 7 must be empty');
assert.equal(((await read('demo.md')).match(/^## [1-8]\. /gm) ?? []).length, 8);
console.log('Contract checks passed for ' + count + ' operations.');
