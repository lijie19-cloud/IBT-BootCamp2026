import type { OpenAPIObject } from '@nestjs/swagger';

const examples: Record<string, unknown> = {
  email: 'customer.one@example.test',
  password: 'CustomerOne-D62-Test!',
  refreshToken: 'replace-with-refresh-token',
  name: 'Doro Wat',
  priceSantim: 12500,
  restaurantId: 1,
  dishId: 1,
  quantity: 2,
  customerName: 'Hana Tesfaye',
  area: 'Bole',
  teleBirrNumber: '0912345678',
  lines: [{ dishId: 1, quantity: 2 }],
  status: 'CONFIRMED',
  message: 'My delivery has not arrived.',
  phone: '0912345678',
  limit: 10,
  offset: 0,
  sort: 'id',
  fields: 'id,name',
  id: 1,
  ms: '1000',
};

const errorSchema = {
  type: 'object' as const,
  required: ['statusCode', 'message', 'path', 'timestamp', 'requestId'],
  properties: {
    statusCode: { type: 'integer' as const, example: 400 },
    message: { type: 'string' as const, example: 'Validation failed' },
    path: { type: 'string' as const, example: '/api/v1/orders' },
    timestamp: { type: 'string' as const, format: 'date-time' },
    requestId: { type: 'string' as const, format: 'uuid' },
  },
};

const failures: Record<string, string> = {
  '400': 'Invalid request or unsupported field',
  '401': 'Missing or invalid bearer credentials',
  '403': 'Role is not permitted',
  '404': 'Resource missing or inaccessible',
  '409': 'Conflicting resource state',
  '413': 'Request or file exceeds the size limit',
  '422': 'Selected resource is not valid for this operation',
  '429': 'Rate limit exceeded',
  '500': 'Unexpected server error',
  '503': 'Required queue unavailable',
};

export function enrichOpenApi(document: OpenAPIObject): OpenAPIObject {
  for (const schema of Object.values(document.components?.schemas ?? {})) {
    if ('$ref' in schema) continue;
    for (const [name, property] of Object.entries(schema.properties ?? {})) {
      if (!('$ref' in property) && name in examples) {
        property.example = examples[name];
      }
    }
  }
  for (const [path, item] of Object.entries(document.paths)) {
    if (!item) continue;
    for (const method of ['get', 'post', 'patch', 'put', 'delete', 'options', 'head'] as const) {
      const operation = item[method];
      if (!operation) continue;
      const group = path.split('/')[3] ?? 'system';
      operation.tags ??= [group];
      const publicRoute = path === '/api/v1/health' || path === '/api/v1/restaurants' ||
        /^\/api\/v1\/restaurants\/\{[^}]+\}\/dishes$/.test(path) ||
        /^\/api\/v1\/auth\/(register|login|refresh)$/.test(path) ||
        path.startsWith('/api/v1/support-messages') || path.startsWith('/api/v1/block/');
      operation.security = publicRoute ? [] : [{ bearer: [] }];
      for (const parameter of operation.parameters ?? []) {
        if (!('$ref' in parameter) && parameter.name in examples) {
          parameter.example = parameter.name === 'id' && path.includes('support-messages')
            ? '00000000-0000-4000-8000-000000000001' : examples[parameter.name];
        }
      }
      const responses = operation.responses;
      const codes = new Set(Object.keys(responses).filter(code => Number(code) >= 400));
      if (path.startsWith('/api/v1')) {
        codes.add('500');
        if (!publicRoute) codes.add('401');
        if (!publicRoute && group !== 'auth') codes.add('403');
        codes.add('429');
        if (method === 'post' || method === 'patch' || operation.parameters?.length) codes.add('400');
        if (path.endsWith('/image')) {
          codes.add('404');
          codes.add('413');
        }
        if (path === '/api/v1/support-messages' && method === 'post') codes.add('503');
        if (path === '/api/v1/support-messages/{id}') codes.add('404');
      }
      for (const code of codes) {
        const existing = responses[code];
        responses[code] = {
          description: existing && 'description' in existing ? existing.description : failures[code] ?? 'Request failed',
          content: { 'application/json': { schema: {
            ...errorSchema,
            properties: { ...errorSchema.properties, statusCode: { type: 'integer', example: Number(code) } },
          } } },
        };
      }
    }
  }
  return document;
}
