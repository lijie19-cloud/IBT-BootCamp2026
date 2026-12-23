import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const api = JSON.parse(await readFile(new URL('openapi.json', root), 'utf8'));
function example(schema, name = '') {
  if (!schema) throw new Error('Missing request schema');
  if (schema.$ref) return example(api.components.schemas[schema.$ref.split('/').at(-1)], name);
  if (schema.example !== undefined) return schema.example;
  if (schema.enum?.length) return schema.enum[0];
  if (schema.type === 'array') return [example(schema.items, name)];
  if (schema.type === 'object' || schema.properties) {
    return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([key, value]) => [key, example(value, key)]));
  }
  if (schema.type === 'integer' || schema.type === 'number') return schema.minimum ?? 1;
  if (schema.type === 'boolean') return true;
  if (schema.type === 'string') return name || 'example';
  throw new Error('Unsupported schema: ' + JSON.stringify(schema));
}
const items = [];
for (const [path, methods] of Object.entries(api.paths)) {
  for (const [method, op] of Object.entries(methods)) {
    if (!['get', 'post', 'patch', 'put', 'delete', 'head', 'options'].includes(method)) continue;
    const url = '{{baseUrl}}' + path.replace(/\{([^}]+)\}/g, ':$1');
    const request = { method: method.toUpperCase(), url, header: [] };
    if (op.security?.length) request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{accessToken}}', type: 'string' }] };
    else request.auth = { type: 'noauth' };
    const params = (op.parameters ?? []).filter(p => !p.$ref);
    const variables = params.filter(p => p.in === 'path').map(p => ({ key: p.name, value: String(p.example ?? example(p.schema, p.name)) }));
    const query = params.filter(p => p.in === 'query').map(p => ({ key: p.name, value: String(p.example ?? example(p.schema, p.name)), disabled: !p.required }));
    request.url = { raw: url, variable: variables, query };
    const content = op.requestBody?.content;
    if (content?.['application/json']) {
      const body = example(content['application/json'].schema);
      if (!Object.keys(body).length) throw new Error('Empty JSON body: ' + path);
      request.header.push({ key: 'Content-Type', value: 'application/json' });
      request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } };
    } else if (content?.['multipart/form-data']) {
      request.body = { mode: 'formdata', formdata: Object.keys(content['multipart/form-data'].schema.properties).map(key => ({ key, type: 'file', src: 'fixtures/sample.png' })) };
    } else if (content) throw new Error('Unsupported content: ' + path);
    items.push({ name: op.summary ?? method.toUpperCase() + ' ' + path, request, response: [] });
  }
}
await writeFile(new URL('addis-eats.openapi.postman_collection.json', root), JSON.stringify({
  info: { name: 'Addis Eats OpenAPI', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'baseUrl', value: 'http://localhost:3000' }, { key: 'accessToken', value: '' }],
  item: items,
}, null, 2) + '\n');
