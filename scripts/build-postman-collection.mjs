import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const openapi = JSON.parse(readFileSync(new URL('../openapi.json', import.meta.url), 'utf8'));
const collectionPath = new URL('../postman/collections/addis-eats.collection.json', import.meta.url);
const base = '{{base_url}}';
const customerAuth = { type: 'bearer', bearer: [{ key: 'token', value: '{{customer_token}}', type: 'string' }] };
const staffAuth = { type: 'bearer', bearer: [{ key: 'token', value: '{{staff_token}}', type: 'string' }] };
const enumAuth = { type: 'bearer', bearer: [{ key: 'token', value: '{{enumeration_token}}', type: 'string' }] };
const noAuth = { type: 'noauth' };

const cases = [
  { folder: '01 Public reads', name: 'Read the authenticated sample greeting.', method: 'GET', path: '/api/v1', code: 200, shape: 'text' },
  { folder: '00 Setup', name: 'Run a short blocking diagnostic.', method: 'GET', path: '/api/v1/block/blocking?ms=1', auth: noAuth, code: 200, shape: 'object' },
  { folder: '00 Setup', name: 'Run a short worker diagnostic.', method: 'GET', path: '/api/v1/block/worker?ms=1', auth: noAuth, code: 200, shape: 'object' },
  { folder: '00 Setup', name: 'Log in as the seeded customer and save both tokens.', method: 'POST', path: '/api/v1/auth/login', auth: noAuth, body: { email: '{{customer_email}}', password: '{{customer_password}}' }, code: 200, shape: 'tokens', save: 'customer' },
  { folder: '00 Setup', name: 'Log in as staff and save both tokens.', method: 'POST', path: '/api/v1/auth/login', auth: noAuth, body: { email: '{{staff_email}}', password: '{{staff_password}}' }, code: 200, shape: 'tokens', save: 'staff' },
  { folder: '00 Setup', name: 'Create a clean customer identity for order enumeration.', method: 'POST', path: '/api/v1/auth/register', auth: noAuth, body: { email: '{{enumeration_email}}', password: '{{attack_password}}' }, code: 201, shape: 'newUser', save: 'enumUser' },
  { folder: '01 Public reads', name: 'Read the health status.', method: 'GET', path: '/api/v1/health', code: 200, shape: 'health' },
  { folder: '01 Public reads', name: 'List restaurants and capture a restaurant ID.', method: 'GET', path: '/api/v1/restaurants', code: 200, shape: 'page', save: 'restaurantCatalog' },
  { folder: '01 Public reads', name: 'List dishes and capture a dish ID.', method: 'GET', path: '/api/v1/dishes?restaurantId={{restaurant_id}}', code: 200, shape: 'page', save: 'dish' },
  { folder: '01 Public reads', name: 'List dishes on the selected restaurant menu.', method: 'GET', path: '/api/v1/restaurants/{{restaurant_id}}/dishes', code: 200, shape: 'page' },
  { folder: '01 Public reads', name: 'Read a dish selected from the catalog.', method: 'GET', path: '/api/v1/dishes/{{dish_id}}', code: 200, shape: 'object' },
  { folder: '01 Public reads', name: 'Reject a nonnumeric dish identifier.', method: 'GET', path: '/api/v1/dishes/not-a-number', code: 400, shape: 'error' },
  { folder: '01 Public reads', name: 'Reject a malformed restaurant filter.', method: 'GET', path: '/api/v1/dishes?restaurantId=not-a-number', code: 400, shape: 'error' },
  { folder: '02 Authentication', name: 'Read the signed-in customer profile.', method: 'GET', path: '/api/v1/auth/me', code: 200, shape: 'user' },
  { folder: '02 Authentication', name: 'Rotate the customer refresh token.', method: 'POST', path: '/api/v1/auth/refresh', auth: noAuth, body: { refreshToken: '{{customer_refresh_token}}' }, code: 200, shape: 'tokens', save: 'customer' },
  { folder: '02 Authentication', name: 'Reject an invalid refresh token.', method: 'POST', path: '/api/v1/auth/refresh', auth: noAuth, body: { refreshToken: 'invalid-refresh-token' }, code: 401, shape: 'error' },
  { folder: '02 Authentication', name: 'Reject a profile request without a token.', method: 'GET', path: '/api/v1/auth/me', auth: noAuth, code: 401, shape: 'error' },
  { folder: '03 Orders', name: 'List the signed-in customer orders and capture an owned order ID.', method: 'GET', path: '/api/v1/orders', code: 200, shape: 'page', save: 'ownedOrder' },
  { folder: '03 Orders', name: 'Filter the customer orders by a supported delivery area.', method: 'GET', path: '/api/v1/orders/by-area?area=Bole', code: 200, shape: 'page' },
  { folder: '03 Orders', name: 'Read one of the customer orders.', method: 'GET', path: '/api/v1/orders/{{owned_order_id}}', code: 200, shape: 'order' },
  { folder: '03 Orders', name: 'Place an order using catalog IDs and capture its ID.', method: 'POST', path: '/api/v1/orders', body: { restaurantId: '{{restaurant_id}}', customerName: 'Postman Customer', area: 'Bole', teleBirrNumber: '0911223344', lines: [{ dishId: '{{dish_id}}', quantity: 1 }] }, code: 201, shape: 'order', save: 'createdOrder' },
  { folder: '03 Orders', name: 'Confirm the newly created order as staff.', method: 'PATCH', path: '/api/v1/orders/{{created_order_id}}', auth: staffAuth, body: { status: 'CONFIRMED' }, code: 200, shape: 'order' },
  { folder: '03 Orders', name: 'Reject an unsupported order area.', method: 'GET', path: '/api/v1/orders/by-area?area=Atlantis', code: 400, shape: 'error' },
  { folder: '03 Orders', name: 'Reject a customer attempt to delete an order.', method: 'DELETE', path: '/api/v1/orders/{{owned_order_id}}', code: 403, shape: 'error' },
  { folder: '03 Orders', name: 'List all orders as staff and capture another order ID.', method: 'GET', path: '/api/v1/orders', auth: staffAuth, code: 200, shape: 'page', save: 'otherOrder' },
  { folder: '03 Orders', name: 'Reject a customer reading another customer order.', method: 'GET', path: '/api/v1/orders/{{other_order_id}}', code: 404, shape: 'error' },
  { folder: '03 Orders', name: 'Reject an order list without authentication.', method: 'GET', path: '/api/v1/orders', auth: noAuth, code: 401, shape: 'error' },
  { folder: '03 Orders', name: 'List orders for the dynamically selected restaurant.', method: 'GET', path: '/api/v1/restaurants/{{restaurant_id}}/orders', code: 200, shape: 'page' },
  { folder: '04 Day 63 attacks', name: 'Enumerate order IDs 1 through 50 and require not found each time.', method: 'GET', path: '/api/v1/orders/{{enumerated_order_id}}', auth: enumAuth, code: 404, shape: 'error', loop: { key: 'order_enum_count', max: 50, idKey: 'enumerated_order_id' } },
  { folder: '04 Day 63 attacks', name: 'Reject registration that tries to assign the staff role.', method: 'POST', path: '/api/v1/auth/register', auth: noAuth, body: { email: 'postman-role-attack@example.test', password: '{{attack_password}}', roles: ['staff'] }, code: 400, shape: 'error' },
  { folder: '04 Day 63 attacks', name: 'Reject six wrong logins and return Retry-After when limited.', method: 'POST', path: '/api/v1/auth/login', auth: noAuth, body: { email: 'postman-unknown@example.test', password: '{{bad_password}}' }, code: 429, shape: 'error', loop: { key: 'failed_login_count', max: 6, firstCodes: 2, retryAfter: true } },
  { folder: '04 Day 63 attacks', name: 'Reject a five megabyte request body.', method: 'POST', path: '/api/v1/auth/register', auth: noAuth, bodyRaw: '{"payload":"{{oversized_body}}"}', code: 413, shape: 'error', oversized: true },
  { folder: '04 Day 63 attacks', name: 'Forbid a customer from deleting an order.', method: 'DELETE', path: '/api/v1/orders/{{owned_order_id}}', code: 403, shape: 'error' },
  { folder: '04 Day 63 attacks', name: 'Reject access without an Authorization header.', method: 'GET', path: '/api/v1/auth/me', auth: noAuth, code: 401, shape: 'error' },
  { folder: '04 Day 63 attacks', name: 'Reject an expired customer access token.', method: 'GET', path: '/api/v1/auth/me', auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{expired_token}}', type: 'string' }] }, code: 401, shape: 'error' },
  { folder: '04 Day 63 attacks', name: 'Hide Swagger documentation in production.', method: 'GET', path: '/docs', code: 200, shape: 'docs' },
  { folder: '04 Day 63 attacks', name: 'Reject a CORS preflight from an untrusted origin.', method: 'OPTIONS', path: '/api/v1/restaurants', headers: [{ key: 'Origin', value: 'https://evil.example' }, { key: 'Access-Control-Request-Method', value: 'GET' }], code: 404, shape: 'cors' },
  { folder: '04 Day 63 attacks', name: 'Verify a server error response does not expose a stack trace.', method: 'GET', path: '/api/v1/slow', code: 408, shape: 'safeError' },
  { folder: '05 Async triage', name: 'Queue a support message and save its generated ID.', method: 'POST', path: '/api/v1/support-messages', auth: noAuth, body: { message: 'My delivery has not arrived yet.' }, code: 201, shape: 'support', save: 'support' },
  { folder: '05 Async triage', name: 'Poll until queued support triage is classified.', method: 'GET', path: '/api/v1/support-messages/{{support_id}}', auth: customerAuth, code: 200, shape: 'classified', poll: true },
  { folder: '05 Async triage', name: 'Return a not-found shape for an unknown support message.', method: 'GET', path: '/api/v1/support-messages/{{missing_support_id}}', auth: customerAuth, code: 404, shape: 'error' },
  { folder: '06 Staff and catalog', name: 'Read all orders with the staff token.', method: 'GET', path: '/api/v1/orders', auth: staffAuth, code: 200, shape: 'page' },
  { folder: '06 Staff and catalog', name: 'Reject a staff attempt to create a restaurant menu dish.', method: 'POST', path: '/api/v1/dishes', auth: staffAuth, body: { name: 'Role boundary probe', priceSantim: 1000, restaurantId: '{{restaurant_id}}' }, code: 403, shape: 'error' },
  { folder: '06 Staff and catalog', name: 'Reject a dish update without restaurant ownership.', method: 'PATCH', path: '/api/v1/dishes/{{dish_id}}', body: { name: 'Unauthorized edit' }, code: 403, shape: 'error', auth: customerAuth },
  { folder: '07 Logout', name: 'Log out the enumeration identity.', method: 'POST', path: '/api/v1/auth/logout', auth: enumAuth, code: 204, shape: 'empty' },
  { folder: '07 Logout', name: 'Reject a revoked refresh token.', method: 'POST', path: '/api/v1/auth/refresh', auth: noAuth, body: { refreshToken: '{{enumeration_refresh_token}}' }, code: 401, shape: 'error' },
  { folder: '00 Setup', name: 'Log in as restaurant', method: 'POST', path: '/api/v1/auth/login', auth: noAuth, body: { email: 'restaurant@example.test', password: 'Restaurant-D62-Test!' }, code: 200, shape: 'tokens', save: 'restaurant' },
  { folder: '05 Authorization matrix', name: "Reject anonymous dish edit", method: "PATCH", path: "/api/v1/dishes/1", auth: noAuth, code: 401, shape: "error", body: {"name":"Rejected"} },
  { folder: '05 Authorization matrix', name: "Reject customer dish edit", method: "PATCH", path: "/api/v1/dishes/1", auth: customerAuth, code: 403, shape: "error", body: {"name":"Rejected"} },
  { folder: '05 Authorization matrix', name: "Reject staff dish edit", method: "PATCH", path: "/api/v1/dishes/1", auth: staffAuth, code: 403, shape: "error", body: {"name":"Rejected"} },
  { folder: '05 Authorization matrix', name: "Reject foreign restaurant dish edit", method: "PATCH", path: "/api/v1/dishes/3", auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{restaurant_token}}', type: 'string' }] }, code: 404, shape: "error", body: {"name":"Rejected"} },
  { folder: '05 Authorization matrix', name: "Allow own restaurant dish edit", method: "PATCH", path: "/api/v1/dishes/1", auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{restaurant_token}}', type: 'string' }] }, code: 200, shape: "object", body: {"name":"Doro Wat"} },
  { folder: '05 Authorization matrix', name: "Reject anonymous order list", method: "GET", path: "/api/v1/orders", auth: noAuth, code: 401, shape: "error" },
  { folder: '05 Authorization matrix', name: "Reject restaurant order list", method: "GET", path: "/api/v1/orders", auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{restaurant_token}}', type: 'string' }] }, code: 403, shape: "error" },
  { folder: '05 Authorization matrix', name: "Reject customer role escalation", method: "POST", path: "/api/v1/auth/register", auth: noAuth, code: 400, shape: "error", body: {"email":"invalid@example.test","password":"ValidPassword123!","roles":["staff"]} },
  { folder: '05 Authorization matrix', name: "Reject foreign restaurant image", method: "POST", path: "/api/v1/restaurants/2/image", auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{restaurant_token}}', type: 'string' }] }, code: 404, shape: "error" },
  { folder: '05 Authorization matrix', name: "Reject foreign dish image", method: "POST", path: "/api/v1/dishes/3/image", auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{restaurant_token}}', type: 'string' }] }, code: 404, shape: "error" },
];

const folders = new Map();
for (const testCase of cases) {
  const [pathOnly] = testCase.path.split('?');
  const apiPath = pathOnly.replace(/:([A-Za-z][A-Za-z0-9_]*)/g, '{$1}').replace(/\{\{.*?\}\}/g, '{id}');
  const matchingPath = Object.keys(openapi.paths).find((candidate) => candidate === apiPath || candidate.split('/').length === apiPath.split('/').length && candidate.split('/').every((segment, index) => segment.startsWith('{') && segment.endsWith('}') || segment === apiPath.split('/')[index]));
  const path = openapi.paths?.[matchingPath];
  if (!path?.[testCase.method.toLowerCase()] && !(testCase.method === 'GET' && apiPath === '/docs') && !(testCase.method === 'OPTIONS' && path) && !/^\/api\/v1\/(restaurants|dishes)\/\d+\/image$/.test(apiPath)) throw new Error(`OpenAPI operation missing: ${testCase.method} ${apiPath}`);
  const operation = path?.[testCase.method.toLowerCase()];
  const script = [
    `pm.test('${testCase.code} status - ${testCase.name.replaceAll("'", "\\'")}', function () { ${testCase.shape === 'docs' ? 'const expected = pm.environment.get("api_mode") === "production" ? 404 : 200; pm.response.to.have.status(expected);' : `pm.response.to.have.status(${testCase.code});`} });`,
    `pm.test('${testCase.shape === 'docs' ? 'Mode-specific' : testCase.code < 400 ? 'Success' : 'Refusal'} response shape - ${testCase.name.replaceAll("'", "\\'")}', function () {`,
    testCase.shape === 'empty'
      ? '  pm.expect(pm.response.text()).to.equal("");'
      : testCase.shape === 'error'
      ? '  const body = pm.response.json(); pm.expect(body).to.include.all.keys("statusCode", "message", "path", "requestId", "timestamp"); pm.expect(body.statusCode).to.equal(pm.response.code);'
      : testCase.shape === 'tokens'
        ? '  const body = pm.response.json(); pm.expect(body.user).to.be.an("object"); pm.expect(body.accessToken).to.be.a("string").and.not.empty; pm.expect(body.refreshToken).to.be.a("string").and.not.empty;'
        : testCase.shape === 'newUser'
          ? '  const body = pm.response.json(); pm.expect(body.user.id).to.be.a("string"); pm.expect(body.user.roles).to.include("customer"); pm.expect(body.accessToken).to.be.a("string").and.not.empty; pm.expect(body.refreshToken).to.be.a("string").and.not.empty;'
        : testCase.shape === 'text'
          ? '  pm.expect(pm.response.text()).to.equal("Hello World!");'
        : testCase.shape === 'health'
          ? '  pm.expect(pm.response.json()).to.have.property("status", "ok");'
          : testCase.shape === 'user'
            ? '  const body = pm.response.json(); pm.expect(body.id).to.be.a("string"); pm.expect(body.roles).to.be.an("array");'
            : testCase.shape === 'page'
              ? '  const body = pm.response.json(); pm.expect(body.data).to.be.an("array"); pm.expect(body.total).to.be.a("number"); pm.expect(body.limit).to.be.a("number"); pm.expect(body.offset).to.be.a("number");'
              : testCase.shape === 'array'
                ? '  const body = pm.response.json(); pm.expect(body).to.be.an("array"); pm.expect(body.length).to.be.greaterThan(0);'
                : testCase.shape === 'support'
                  ? '  const body = pm.response.json(); pm.expect(body.id).to.be.a("string"); pm.expect(body.status).to.equal("pending"); pm.expect(body.triage).to.be.an("object");'
                  : testCase.shape === 'classified'
                    ? '  const body = pm.response.json(); pm.expect(body.id).to.be.a("string"); pm.expect(body.status).to.equal("classified"); pm.expect(body.triage.category).to.be.a("string");'
                    : testCase.shape === 'order'
                      ? '  const body = pm.response.json(); pm.expect(body.id).to.be.a("number"); pm.expect(body.restaurantId).to.be.a("number"); pm.expect(body.status).to.be.a("string"); pm.expect(body.lines).to.be.an("array");'
                      : testCase.shape === 'cors'
                        ? '  pm.expect(pm.response.headers.has("Access-Control-Allow-Origin")).to.equal(false);'
                        : testCase.shape === 'docs'
                          ? '  if (pm.response.code === 200) pm.expect(pm.response.text()).to.include("Swagger"); else pm.expect(pm.response.json().statusCode).to.equal(404);'
                          : testCase.shape === 'safeError'
                            ? '  pm.expect(pm.response.text()).not.to.match(/stack|TypeError|Error:/i);'
                            : '  pm.expect(pm.response.json()).to.be.an("object");',
    '});',
  ];
  if (testCase.save === 'customer' || testCase.save === 'staff' || testCase.save === 'restaurant') {
    const prefix = testCase.save;
    script.unshift(`if (pm.response.code === ${testCase.code}) { const b = pm.response.json(); pm.environment.set('${prefix}_token', b.accessToken); pm.environment.set('${prefix}_refresh_token', b.refreshToken); pm.environment.set('${prefix}_id', b.user.id); }`);
  }
  if (testCase.save === 'enumUser') script.unshift('if (pm.response.code === 201) pm.environment.set("enumeration_token", pm.response.json().accessToken); pm.environment.set("enumeration_refresh_token", pm.response.json().refreshToken);');
  if (testCase.save === 'restaurantCatalog') script.unshift('if (pm.response.code === 200) pm.environment.set("restaurant_id", pm.response.json().data[0].id);');
  if (testCase.save === 'dish') script.unshift('if (pm.response.code === 200) pm.environment.set("dish_id", pm.response.json().data[0].id);');
  if (testCase.save === 'ownedOrder') script.unshift('if (pm.response.code === 200) { const b = pm.response.json(); const rows = b.data || b; if (rows.length) pm.environment.set("owned_order_id", rows[0].id); }');
  if (testCase.save === 'otherOrder') script.unshift('if (pm.response.code === 200) { const b = pm.response.json(); const rows = b.data || b; const other = rows.find((x) => x.customerId !== pm.environment.get("customer_id")); if (other) pm.environment.set("other_order_id", other.id); }');
  if (testCase.save === 'createdOrder') script.unshift('if (pm.response.code === 201) pm.environment.set("created_order_id", pm.response.json().id);');
  if (testCase.save === 'support') script.unshift('if (pm.response.code === 201) pm.environment.set("support_id", pm.response.json().id);');
  if (testCase.loop) {
    const { key, max, idKey, firstCodes, retryAfter } = testCase.loop;
    const expected = firstCodes ? `const expected = n <= ${firstCodes} ? 401 : 429; pm.response.to.have.status(expected); ${retryAfter ? 'if (expected === 429) pm.expect(pm.response.headers.get("Retry-After")).to.be.a("string").and.not.empty;' : ''}` : `pm.response.to.have.status(${testCase.code});`;
    const statusAssertion = `pm.test('Enumerated refusal status - ${testCase.name.replaceAll("'", "\\'")}', function () { const n = Number(pm.environment.get('${key}')); ${expected} });`;
    if (firstCodes) {
      const shapeAssertion = `pm.test('Authentication refusal shape and rate limit header - ${testCase.name.replaceAll("'", "\\'")}', function () { const n = Number(pm.environment.get('${key}')); const body = pm.response.json(); pm.expect(body).to.include.all.keys("statusCode", "message", "path", "requestId", "timestamp"); if (n <= ${firstCodes}) pm.expect(body.statusCode).to.equal(401); else { pm.expect(body.statusCode).to.equal(429); pm.expect(pm.response.headers.get("Retry-After")).to.be.a("string").and.not.empty; } });`;
      script.splice(0, script.length, statusAssertion, shapeAssertion);
    } else script[0] = statusAssertion;
    script.push(`const n = Number(pm.environment.get('${key}')); if (n < ${max}) { pm.environment.set('${key}', n + 1); postman.setNextRequest(pm.info.requestName); } else pm.environment.unset('${key}');`);
  }
  if (testCase.poll) script.push('if (pm.response.code === 200 && pm.response.json().status !== "classified") { const n = Number(pm.environment.get("triage_poll_count") || 0) + 1; pm.environment.set("triage_poll_count", n); if (n < 60) postman.setNextRequest(pm.info.requestName); else pm.test("Triage finished within 60 polls", function () { pm.expect(pm.response.json().status).to.equal("classified"); }); } else pm.environment.unset("triage_poll_count");');
  const requestEvents = [];
  if (testCase.loop) {
    const { key, idKey } = testCase.loop;
    requestEvents.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: [`let n = Number(pm.environment.get('${key}') || 1); pm.environment.set('${key}', n);${idKey ? ` pm.environment.set('${idKey}', n);` : ''}`] } });
  }
  if (testCase.oversized) requestEvents.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: ['pm.environment.set("oversized_body", "x".repeat(5 * 1024 * 1024));'] } });
  const item = {
    name: testCase.name,
    request: {
      method: testCase.method,
      header: [...(testCase.body || testCase.bodyRaw ? [{ key: 'Content-Type', value: 'application/json' }] : []), ...(testCase.headers ?? [])],
      ...(testCase.auth ? { auth: testCase.auth } : {}),
      url: { raw: `${base}${testCase.path}`, host: [base], path: testCase.path.split('?')[0].replace(/^\//, '').split('/'), ...(testCase.path.includes('?') ? { query: testCase.path.split('?')[1].split('&').map((part) => { const [key, value = ''] = part.split('='); return { key: decodeURIComponent(key), value: decodeURIComponent(value), disabled: false }; }) } : {}) },
      ...((testCase.body || testCase.bodyRaw) ? { body: { mode: 'raw', raw: testCase.bodyRaw ?? JSON.stringify(testCase.body, null, 2).replace(/"\{\{(restaurant_id|dish_id)\}\}"/g, '{{$1}}'), options: { raw: { language: 'json' } } } } : {}),
      description: operation?.summary ?? testCase.name,
    },
    event: [...requestEvents, { listen: 'test', script: { type: 'text/javascript', exec: script } }],
  };
  if (!folders.has(testCase.folder)) folders.set(testCase.folder, []);
  folders.get(testCase.folder).push(item);
}

const folderItems = [...folders].sort(([a], [b]) => a.localeCompare(b)).map(([name, item]) => ({ name, item }));
const collection = {
  info: {
    name: 'The Addis Eats Collection',
    description: `Generated from this repository's openapi.json. ${cases.length} requests include named status and response-shape assertions; ${cases.filter((c) => c.code >= 400).length} expect refusals.`,
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
  },
  auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{customer_token}}', type: 'string' }] },
  event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: ['const suffix = pm.variables.replaceIn("{{$guid}}");', 'pm.environment.set("missing_support_id", suffix);', 'pm.environment.set("enumeration_email", "postman-enum-" + suffix + "@example.test");', 'pm.environment.set("bad_password", "Invalid-" + suffix);', 'pm.environment.set("attack_password", "Valid9-" + suffix);', 'pm.environment.set("expired_token", "expired.invalid.token");'] } }],
  variable: ['base_url', 'api_mode', 'customer_token', 'customer_refresh_token', 'staff_token', 'staff_refresh_token', 'enumeration_token', 'enumeration_email', 'restaurant_id', 'dish_id', 'owned_order_id', 'created_order_id', 'other_order_id', 'support_id', 'missing_support_id', 'enumerated_order_id', 'order_enum_count', 'failed_login_count', 'bad_password', 'attack_password', 'oversized_body', 'expired_token', 'triage_poll_count'].map((key) => ({ key, value: key === 'base_url' ? '{{base_url}}' : '' })),
  item: folderItems,
};
mkdirSync(new URL('../postman/collections/', import.meta.url), { recursive: true });
writeFileSync(collectionPath, `${JSON.stringify(collection, null, 2)}\n`);
console.log(`Wrote ${cases.length} requests (${cases.filter((c) => c.code >= 400).length} expected refusals).`);
