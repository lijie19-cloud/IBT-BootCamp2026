// Generates Postman v3 YAML requests for the Addis Eats API collection.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('../../postman/collections/Addis Eats API/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1').replaceAll('%20', ' ');

const q = (s) => `'${String(s).replaceAll("'", "''")}'`;
const block = (text, indent) => text.split('\n').map((l) => (l.length ? ' '.repeat(indent) + l : '')).join('\n');

// ---------- reusable script snippets ----------
const status = (code) => `pm.test('Status code is ${code}', function () {\n  pm.response.to.have.status(${code});\n});`;
const json = `const body = pm.response.json();`;
const errorShape = (code) => `${status(code)}

pm.test('Error body follows the API error shape', function () {
  const body = pm.response.json();
  pm.expect(body).to.have.property('statusCode', ${code});
  pm.expect(body).to.have.property('message');
  pm.expect(body).to.have.property('path');
  pm.expect(body).to.have.property('requestId');
});`;
const pageShape = (extra = '') => `pm.test('Response is a page with data/total/limit/offset', function () {
  const body = pm.response.json();
  pm.expect(body).to.have.all.keys('data', 'total', 'limit', 'offset');
  pm.expect(body.data).to.be.an('array');
  pm.expect(body.total).to.be.a('number');
  pm.expect(body.limit).to.be.a('number');
  pm.expect(body.offset).to.be.a('number');
});${extra}`;
const jsonHeader = `pm.test('Content-Type is JSON', function () {
  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');
});`;

const loginScript = (varName, role) => `${status(200)}

${jsonHeader}

pm.test('Login returns user and tokens', function () {
  const body = pm.response.json();
  pm.expect(body).to.have.property('accessToken').that.is.a('string').and.is.not.empty;
  pm.expect(body).to.have.property('refreshToken').that.is.a('string').and.is.not.empty;
  pm.expect(body.user).to.include.keys('id', 'email', 'roles');
  pm.expect(body.user.roles).to.include('${role}');
});

const login = pm.response.json();
if (login.accessToken) {
  pm.environment.set('${varName}', login.accessToken);
  pm.environment.set('accessToken', login.accessToken);
  pm.environment.set('refreshToken', login.refreshToken);
  if (login.user && login.user.restaurantId) {
    pm.environment.set('restaurantId', String(login.user.restaurantId));
  }
}`;

// ---------- request model ----------
// { folder, file, name, method, url, query:[[k,v]], headers:{}, body:{type,content}, auth:'noauth'|'inherit'|{token}, pre, post, path:[[k,v]] }
const reqs = [];
const add = (r) => reqs.push(r);
const tokenAuth = (v) => ({ type: 'bearer', credentials: [{ key: 'token', value: `{{${v}}}` }] });
const jbody = (o) => ({ type: 'json', content: typeof o === 'string' ? o : JSON.stringify(o, null, 2) });

// ===== 00 System =====
add({ folder: 'System', name: 'Health', method: 'GET', url: '{{baseUrl}}/health', auth: 'noauth',
  post: `${status(200)}\n\n${jsonHeader}\n\npm.test('Health reports ok', function () {\n  pm.expect(pm.response.json()).to.have.property('status', 'ok');\n});` });
add({ folder: 'System', name: 'Greeting (unauthenticated 401)', method: 'GET', url: '{{baseUrl}}', auth: 'noauth', post: errorShape(401) });
add({ folder: 'System', name: 'Greeting', method: 'GET', url: '{{baseUrl}}', auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\npm.test('Greeting body is not empty', function () {\n  pm.expect(pm.response.text()).to.be.a('string').and.not.empty;\n});` });
add({ folder: 'System', name: 'Slow (unauthenticated 401)', method: 'GET', url: '{{baseUrl}}/slow', auth: 'noauth', post: errorShape(401) });
add({ folder: 'System', name: 'Block - blocking diagnostic', method: 'GET', url: '{{baseUrl}}/block/blocking?ms=50', query: [['ms', '50']], auth: 'noauth',
  post: `${status(200)}\n\npm.test('elapsedMs is at least the requested duration', function () {\n  const body = pm.response.json();\n  pm.expect(body.elapsedMs).to.be.a('number').and.at.least(50);\n});` });
add({ folder: 'System', name: 'Block - blocking invalid ms (400)', method: 'GET', url: '{{baseUrl}}/block/blocking?ms=0', query: [['ms', '0']], auth: 'noauth', post: errorShape(400) });
add({ folder: 'System', name: 'Block - worker diagnostic', method: 'GET', url: '{{baseUrl}}/block/worker?ms=50', query: [['ms', '50']], auth: 'noauth',
  post: `pm.test('Status code is 200 (worker build available) or 500 (worker not compiled)', function () {\n  pm.expect(pm.response.code).to.be.oneOf([200, 500]);\n});\n\nif (pm.response.code === 200) {\n  pm.test('elapsedMs is a number', function () {\n    pm.expect(pm.response.json().elapsedMs).to.be.a('number');\n  });\n}` });
add({ folder: 'System', name: 'Block - worker invalid ms (400)', method: 'GET', url: '{{baseUrl}}/block/worker?ms=abc', query: [['ms', 'abc']], auth: 'noauth', post: errorShape(400) });

// ===== Auth =====
const logins = [
  ['Login - customer one', 'customerEmail', 'customerPassword', 'customerToken', 'customer'],
  ['Login - customer two', 'customer2Email', 'customer2Password', 'customer2Token', 'customer'],
  ['Login - courier', 'courierEmail', 'courierPassword', 'courierToken', 'courier'],
  ['Login - restaurant', 'restaurantEmail', 'restaurantPassword', 'restaurantToken', 'restaurant'],
  ['Login - staff', 'staffEmail', 'staffPassword', 'staffToken', 'staff'],
];
for (const [name, e, p, v, role] of logins) {
  add({ folder: 'Auth', name, method: 'POST', url: '{{baseUrl}}/auth/login', auth: 'noauth',
    headers: { 'Content-Type': 'application/json' },
    body: jbody({ email: `{{${e}}}`, password: `{{${p}}}` }), post: loginScript(v, role) });
}
add({ folder: 'Auth', name: 'Register customer', method: 'POST', url: '{{baseUrl}}/auth/register', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' },
  pre: `const email = 'postman.' + Date.now() + '@example.test';\npm.environment.set('registeredEmail', email);`,
  body: jbody({ email: '{{registeredEmail}}', password: 'Registered-Pass-1!' }),
  post: `${status(201)}\n\npm.test('Registration returns a user object', function () {\n  const body = pm.response.json();\n  const user = body.user || body;\n  pm.expect(user).to.have.property('email', pm.environment.get('registeredEmail'));\n  pm.expect(user).to.have.property('id');\n  pm.expect(JSON.stringify(body)).to.not.include('Registered-Pass-1!');\n});` });
add({ folder: 'Auth', name: 'Register - invalid body (400)', method: 'POST', url: '{{baseUrl}}/auth/register', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({ email: 'not-an-email', password: 'short' }),
  post: `${errorShape(400)}\n\npm.test('Validation messages are returned', function () {\n  const msg = pm.response.json().message;\n  pm.expect(msg).to.satisfy(function (m) { return Array.isArray(m) ? m.length > 0 : typeof m === 'string' && m.length > 0; });\n});` });
add({ folder: 'Auth', name: 'Login - invalid body (400)', method: 'POST', url: '{{baseUrl}}/auth/login', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({ email: 'not-an-email' }), post: errorShape(400) });
add({ folder: 'Auth', name: 'Refresh token', method: 'POST', url: '{{baseUrl}}/auth/refresh', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({ refreshToken: '{{refreshToken}}' }),
  post: `${status(200)}\n\npm.test('Refresh returns a new token pair', function () {\n  const body = pm.response.json();\n  pm.expect(body).to.have.property('accessToken').that.is.a('string').and.not.empty;\n  pm.expect(body).to.have.property('refreshToken').that.is.a('string').and.not.empty;\n});\n\nconst refreshed = pm.response.json();\nif (refreshed.accessToken) {\n  pm.environment.set('refreshToken', refreshed.refreshToken);\n}` });
add({ folder: 'Auth', name: 'Refresh - invalid body (400)', method: 'POST', url: '{{baseUrl}}/auth/refresh', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({}), post: errorShape(400) });
add({ folder: 'Auth', name: 'Me', method: 'GET', url: '{{baseUrl}}/auth/me', auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\npm.test('Profile has id, email, roles', function () {\n  const body = pm.response.json();\n  pm.expect(body).to.include.keys('id', 'email', 'roles');\n  pm.expect(body.email).to.eql(pm.environment.get('customerEmail'));\n  pm.expect(body.roles).to.be.an('array').that.includes('customer');\n  pm.expect(body).to.not.have.property('password');\n});` });
add({ folder: 'Auth', name: 'Me - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/auth/me', auth: 'noauth', post: errorShape(401) });
add({ folder: 'Auth', name: 'Me - invalid token (401)', method: 'GET', url: '{{baseUrl}}/auth/me', auth: tokenAuth('invalidToken'), post: errorShape(401) });
add({ folder: 'Auth', name: 'Logout - unauthenticated (401)', method: 'POST', url: '{{baseUrl}}/auth/logout', auth: 'noauth', post: errorShape(401) });
add({ folder: 'Auth', name: 'Logout', method: 'POST', url: '{{baseUrl}}/auth/logout', auth: tokenAuth('customer2Token'),
  post: `${status(204)}\n\npm.test('Response body is empty', function () {\n  pm.expect(pm.response.text()).to.eql('');\n});` });

// ===== Restaurants =====
add({ folder: 'Restaurants', name: 'List restaurants', method: 'GET', url: '{{baseUrl}}/restaurants', auth: 'noauth',
  post: `${status(200)}\n\n${jsonHeader}\n\n${pageShape()}\n\npm.test('Each restaurant has id, name, area, isOpen', function () {\n  pm.response.json().data.forEach(function (r) {\n    pm.expect(r).to.include.keys('id', 'name', 'area', 'isOpen');\n    pm.expect(r.id).to.be.a('number');\n    pm.expect(r.name).to.be.a('string');\n    pm.expect(r.isOpen).to.be.a('boolean');\n  });\n});\n\nconst list = pm.response.json().data;\nif (list.length) {\n  pm.environment.set('restaurantId', String(list[0].id));\n}` });
add({ folder: 'Restaurants', name: 'List restaurants - paginated', method: 'GET', url: '{{baseUrl}}/restaurants?limit=2&offset=1', query: [['limit', '2'], ['offset', '1']], auth: 'noauth',
  post: `${status(200)}\n\npm.test('Pagination values are honoured', function () {\n  const body = pm.response.json();\n  pm.expect(body.limit).to.eql(2);\n  pm.expect(body.offset).to.eql(1);\n  pm.expect(body.data.length).to.be.at.most(2);\n});` });
add({ folder: 'Restaurants', name: 'List restaurants - limit too large (400)', method: 'GET', url: '{{baseUrl}}/restaurants?limit=999', query: [['limit', '999']], auth: 'noauth', post: errorShape(400) });
add({ folder: 'Restaurants', name: 'List restaurant dishes', method: 'GET', url: '{{baseUrl}}/restaurants/:id/dishes', auth: 'noauth', path: [['id', '{{restaurantId}}']],
  post: `${status(200)}\n\n${pageShape()}\n\npm.test('Each dish belongs to the restaurant and has a price', function () {\n  pm.response.json().data.forEach(function (d) {\n    pm.expect(d).to.include.keys('id', 'name', 'priceSantim', 'restaurantId');\n    pm.expect(d.restaurantId).to.eql(Number(pm.environment.get('restaurantId')));\n    pm.expect(d.priceSantim).to.be.a('number');\n  });\n});` });
add({ folder: 'Restaurants', name: 'List restaurant dishes - invalid id (400)', method: 'GET', url: '{{baseUrl}}/restaurants/:id/dishes', auth: 'noauth', path: [['id', 'abc']], post: errorShape(400) });
add({ folder: 'Restaurants', name: 'List restaurant orders - staff', method: 'GET', url: '{{baseUrl}}/restaurants/:id/orders', auth: tokenAuth('staffToken'), path: [['id', '{{restaurantId}}']],
  post: `${status(200)}\n\n${pageShape()}\n\npm.test('Every order belongs to the restaurant', function () {\n  pm.response.json().data.forEach(function (o) {\n    pm.expect(o.restaurantId).to.eql(Number(pm.environment.get('restaurantId')));\n  });\n});` });
add({ folder: 'Restaurants', name: 'List restaurant orders - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/restaurants/:id/orders', auth: 'noauth', path: [['id', '{{restaurantId}}']], post: errorShape(401) });
add({ folder: 'Restaurants', name: 'List restaurant orders - forbidden role (403)', method: 'GET', url: '{{baseUrl}}/restaurants/:id/orders', auth: tokenAuth('courierToken'), path: [['id', '{{restaurantId}}']], post: errorShape(403) });
add({ folder: 'Restaurants', name: 'List restaurant orders - not found (404)', method: 'GET', url: '{{baseUrl}}/restaurants/:id/orders', auth: tokenAuth('staffToken'), path: [['id', '99999']], post: errorShape(404) });
add({ folder: 'Restaurants', name: 'List restaurant orders - invalid id (400)', method: 'GET', url: '{{baseUrl}}/restaurants/:id/orders', auth: tokenAuth('staffToken'), path: [['id', 'abc']], post: errorShape(400) });

// ===== Dishes =====
const dishShape = `pm.test('Dish has id, name, priceSantim, restaurantId', function () {
  const d = pm.response.json();
  pm.expect(d).to.include.keys('id', 'name', 'priceSantim', 'restaurantId');
  pm.expect(d.id).to.be.a('number');
  pm.expect(d.name).to.be.a('string');
  pm.expect(d.priceSantim).to.be.a('number');
});`;
add({ folder: 'Dishes', name: 'List dishes', method: 'GET', url: '{{baseUrl}}/dishes', auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\n${pageShape()}\n\nconst dishes = pm.response.json().data;\nif (dishes.length) {\n  pm.environment.set('dishId', String(dishes[0].id));\n}` });
add({ folder: 'Dishes', name: 'List dishes - filtered with field projection', method: 'GET', url: '{{baseUrl}}/dishes?restaurantId=1&fields=id,name', query: [['restaurantId', '1'], ['fields', 'id,name']], auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\npm.test('Only projected fields are returned', function () {\n  pm.response.json().data.forEach(function (d) {\n    pm.expect(Object.keys(d).sort()).to.eql(['id', 'name']);\n  });\n});` });
add({ folder: 'Dishes', name: 'List dishes - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/dishes', auth: 'noauth', post: errorShape(401) });
add({ folder: 'Dishes', name: 'List dishes - invalid restaurantId (400)', method: 'GET', url: '{{baseUrl}}/dishes?restaurantId=abc', query: [['restaurantId', 'abc']], auth: tokenAuth('customerToken'), post: errorShape(400) });
add({ folder: 'Dishes', name: 'List dishes - invalid field (400)', method: 'GET', url: '{{baseUrl}}/dishes?fields=secret', query: [['fields', 'secret']], auth: tokenAuth('customerToken'), post: errorShape(400) });
add({ folder: 'Dishes', name: 'Get dish', method: 'GET', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('customerToken'), path: [['id', '{{dishId}}']],
  post: `${status(200)}\n\n${dishShape}\n\npm.test('Dish id matches the request', function () {\n  pm.expect(pm.response.json().id).to.eql(Number(pm.environment.get('dishId')));\n});` });
add({ folder: 'Dishes', name: 'Get dish - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/dishes/:id', auth: 'noauth', path: [['id', '{{dishId}}']], post: errorShape(401) });
add({ folder: 'Dishes', name: 'Get dish - invalid id (400)', method: 'GET', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('customerToken'), path: [['id', 'not-a-number']], post: errorShape(400) });
add({ folder: 'Dishes', name: 'Get dish - not found (404)', method: 'GET', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('customerToken'), path: [['id', '99999']], post: errorShape(404) });
add({ folder: 'Dishes', name: 'Create dish', method: 'POST', url: '{{baseUrl}}/dishes', auth: tokenAuth('restaurantToken'),
  headers: { 'Content-Type': 'application/json' },
  pre: `pm.environment.set('newDishName', 'Postman Dish ' + Date.now());`,
  body: jbody({ name: '{{newDishName}}', priceSantim: 55000, restaurantId: 1 }),
  post: `${status(201)}\n\n${dishShape}\n\npm.test('Location header points at the new dish', function () {\n  const dish = pm.response.json();\n  pm.expect(pm.response.headers.get('Location')).to.include('/dishes/' + dish.id);\n});\n\npm.test('Created dish echoes request values', function () {\n  const dish = pm.response.json();\n  pm.expect(dish.name).to.eql(pm.environment.get('newDishName'));\n  pm.expect(dish.priceSantim).to.eql(55000);\n  pm.expect(dish.restaurantId).to.eql(1);\n});\n\nconst created = pm.response.json();\nif (created.id) {\n  pm.environment.set('createdDishId', String(created.id));\n}` });
add({ folder: 'Dishes', name: 'Create dish - unauthenticated (401)', method: 'POST', url: '{{baseUrl}}/dishes', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'No Auth Dish', priceSantim: 1000, restaurantId: 1 }), post: errorShape(401) });
add({ folder: 'Dishes', name: 'Create dish - customer forbidden (403)', method: 'POST', url: '{{baseUrl}}/dishes', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Forbidden Dish', priceSantim: 1000, restaurantId: 1 }), post: errorShape(403) });
add({ folder: 'Dishes', name: 'Create dish - invalid body (400)', method: 'POST', url: '{{baseUrl}}/dishes', auth: tokenAuth('restaurantToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: '', priceSantim: -5, restaurantId: 0 }), post: errorShape(400) });
add({ folder: 'Dishes', name: 'Create dish - restaurant not found (404)', method: 'POST', url: '{{baseUrl}}/dishes', auth: tokenAuth('restaurantToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Ghost Dish', priceSantim: 1000, restaurantId: 99999 }),
  post: `pm.test('Status code is 404 (unknown restaurant) or 403/404 by ownership policy', function () {\n  pm.expect(pm.response.code).to.be.oneOf([403, 404]);\n});\n\npm.test('Error body follows the API error shape', function () {\n  const body = pm.response.json();\n  pm.expect(body).to.include.keys('statusCode', 'message', 'path', 'requestId');\n});` });
add({ folder: 'Dishes', name: 'Update dish', method: 'PATCH', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('restaurantToken'), path: [['id', '{{createdDishId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Postman Dish Updated', priceSantim: 60000 }),
  post: `${status(200)}\n\n${dishShape}\n\npm.test('Dish reflects the update', function () {\n  const dish = pm.response.json();\n  pm.expect(dish.name).to.eql('Postman Dish Updated');\n  pm.expect(dish.priceSantim).to.eql(60000);\n  pm.expect(dish.id).to.eql(Number(pm.environment.get('createdDishId')));\n});` });
add({ folder: 'Dishes', name: 'Update dish - unauthenticated (401)', method: 'PATCH', url: '{{baseUrl}}/dishes/:id', auth: 'noauth', path: [['id', '{{createdDishId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Nope' }), post: errorShape(401) });
add({ folder: 'Dishes', name: 'Update dish - customer forbidden (403)', method: 'PATCH', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('customerToken'), path: [['id', '{{createdDishId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Nope' }), post: errorShape(403) });
add({ folder: 'Dishes', name: 'Update dish - invalid body (400)', method: 'PATCH', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('restaurantToken'), path: [['id', '{{createdDishId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ priceSantim: 'free' }), post: errorShape(400) });
add({ folder: 'Dishes', name: 'Update dish - not found (404)', method: 'PATCH', url: '{{baseUrl}}/dishes/:id', auth: tokenAuth('restaurantToken'), path: [['id', '99999']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ name: 'Ghost' }), post: errorShape(404) });

// ===== Orders =====
const orderShape = `pm.test('Order has expected fields', function () {
  const o = pm.response.json();
  pm.expect(o).to.include.keys('id', 'restaurantId', 'customerName', 'area', 'status', 'totalSantim');
  pm.expect(o.id).to.be.a('number');
  pm.expect(o.status).to.be.oneOf(['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'ON_THE_WAY', 'CANCELLED', 'DELIVERED']);
  pm.expect(o.totalSantim).to.be.a('number');
});`;
const newOrder = { restaurantId: 1, customerName: 'Postman Tester', area: 'Bole', teleBirrNumber: '0911223344', lines: [{ dishId: 1, quantity: 2 }] };
add({ folder: 'Orders', name: 'Create order', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody(newOrder),
  post: `${status(201)}\n\n${orderShape}\n\npm.test('Location header points at the new order', function () {\n  pm.expect(pm.response.headers.get('Location')).to.include('/orders/' + pm.response.json().id);\n});\n\npm.test('New order starts as PENDING for the requested restaurant', function () {\n  const o = pm.response.json();\n  pm.expect(o.status).to.eql('PENDING');\n  pm.expect(o.restaurantId).to.eql(1);\n  pm.expect(o.area).to.eql('Bole');\n});\n\nconst order = pm.response.json();\nif (order.id) {\n  pm.environment.set('orderId', String(order.id));\n}` });
add({ folder: 'Orders', name: 'Create order - unauthenticated (401)', method: 'POST', url: '{{baseUrl}}/orders', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody(newOrder), post: errorShape(401) });
add({ folder: 'Orders', name: 'Create order - staff forbidden (403)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('staffToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody(newOrder), post: errorShape(403) });
add({ folder: 'Orders', name: 'Create order - invalid TeleBirr number (400)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, teleBirrNumber: '12345' }), post: errorShape(400) });
add({ folder: 'Orders', name: 'Create order - empty lines (400)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, lines: [] }), post: errorShape(400) });
add({ folder: 'Orders', name: 'Create order - unknown property (400)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, totalSantim: 1 }), post: errorShape(400) });
add({ folder: 'Orders', name: 'Create order - restaurant not found (404)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, restaurantId: 99999 }), post: errorShape(404) });
add({ folder: 'Orders', name: 'Create order - closed restaurant (409)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, restaurantId: 4 }),
  post: `pm.test('Status code is 409 (closed) or 422 (dish not on that menu)', function () {\n  pm.expect(pm.response.code).to.be.oneOf([409, 422]);\n});\n\npm.test('Error body follows the API error shape', function () {\n  pm.expect(pm.response.json()).to.include.keys('statusCode', 'message');\n});` });
add({ folder: 'Orders', name: 'Create order - dish from another restaurant (422)', method: 'POST', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  headers: { 'Content-Type': 'application/json' }, body: jbody({ ...newOrder, restaurantId: 2 }), post: errorShape(422) });
add({ folder: 'Orders', name: 'List orders', method: 'GET', url: '{{baseUrl}}/orders', auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\n${pageShape()}\n\npm.test('Orders have expected fields', function () {\n  pm.response.json().data.forEach(function (o) {\n    pm.expect(o).to.include.keys('id', 'restaurantId', 'status', 'totalSantim', 'area');\n  });\n});` });
add({ folder: 'Orders', name: 'List orders - filter, sort, paginate', method: 'GET', url: '{{baseUrl}}/orders?status=PENDING,CONFIRMED&area=Bole&limit=3&offset=0&sort=-totalSantim',
  query: [['status', 'PENDING,CONFIRMED'], ['area', 'Bole'], ['limit', '3'], ['offset', '0'], ['sort', '-totalSantim']], auth: tokenAuth('staffToken'),
  post: `${status(200)}\n\n${pageShape()}\n\npm.test('Filters and sort are applied', function () {\n  const body = pm.response.json();\n  pm.expect(body.limit).to.eql(3);\n  pm.expect(body.data.length).to.be.at.most(3);\n  body.data.forEach(function (o) {\n    pm.expect(o.status).to.be.oneOf(['PENDING', 'CONFIRMED']);\n    pm.expect(o.area).to.eql('Bole');\n  });\n  const totals = body.data.map(function (o) { return o.totalSantim; });\n  pm.expect(totals).to.eql(totals.slice().sort(function (a, b) { return b - a; }));\n});` });
add({ folder: 'Orders', name: 'List orders - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/orders', auth: 'noauth', post: errorShape(401) });
add({ folder: 'Orders', name: 'List orders - courier forbidden (403)', method: 'GET', url: '{{baseUrl}}/orders', auth: tokenAuth('courierToken'), post: errorShape(403) });
add({ folder: 'Orders', name: 'List orders - limit too large (400)', method: 'GET', url: '{{baseUrl}}/orders?limit=999', query: [['limit', '999']], auth: tokenAuth('customerToken'), post: errorShape(400) });
add({ folder: 'Orders', name: 'List orders - invalid status (400)', method: 'GET', url: '{{baseUrl}}/orders?status=NOPE', query: [['status', 'NOPE']], auth: tokenAuth('customerToken'), post: errorShape(400) });
add({ folder: 'Orders', name: 'List orders by area', method: 'GET', url: '{{baseUrl}}/orders/by-area?area=Bole', query: [['area', 'Bole']], auth: tokenAuth('customerToken'),
  post: `${status(200)}\n\n${pageShape()}\n\npm.test('All orders are in Bole', function () {\n  pm.response.json().data.forEach(function (o) {\n    pm.expect(o.area).to.eql('Bole');\n  });\n});` });
add({ folder: 'Orders', name: 'List orders by area - unsupported area (400)', method: 'GET', url: '{{baseUrl}}/orders/by-area?area=Mars', query: [['area', 'Mars']], auth: tokenAuth('customerToken'), post: errorShape(400) });
add({ folder: 'Orders', name: 'List orders by area - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/orders/by-area?area=Bole', query: [['area', 'Bole']], auth: 'noauth', post: errorShape(401) });
add({ folder: 'Orders', name: 'Get order', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '{{orderId}}']],
  post: `${status(200)}\n\n${orderShape}\n\npm.test('Order id matches the created order', function () {\n  pm.expect(pm.response.json().id).to.eql(Number(pm.environment.get('orderId')));\n});` });
add({ folder: 'Orders', name: 'Get order - unauthenticated (401)', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: 'noauth', path: [['id', '{{orderId}}']], post: errorShape(401) });
add({ folder: 'Orders', name: 'Get order - courier forbidden (403)', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('courierToken'), path: [['id', '{{orderId}}']], post: errorShape(403) });
add({ folder: 'Orders', name: 'Get order - not found (404)', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '99999']], post: errorShape(404) });
add({ folder: 'Orders', name: 'Get order - other customer sees 404', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customer2Token'), path: [['id', '{{orderId}}']], post: errorShape(404) });
add({ folder: 'Orders', name: 'Get order - invalid id (400)', method: 'GET', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', 'abc']], post: errorShape(400) });
add({ folder: 'Orders', name: 'Update order status', method: 'PATCH', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '{{orderId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ status: 'CANCELLED' }),
  post: `${status(200)}\n\n${orderShape}\n\npm.test('Order status is updated', function () {\n  pm.expect(pm.response.json().status).to.eql('CANCELLED');\n});` });
add({ folder: 'Orders', name: 'Update order status - unauthenticated (401)', method: 'PATCH', url: '{{baseUrl}}/orders/:id', auth: 'noauth', path: [['id', '{{orderId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ status: 'CONFIRMED' }), post: errorShape(401) });
add({ folder: 'Orders', name: 'Update order status - invalid status (400)', method: 'PATCH', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '{{orderId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ status: 'TELEPORTED' }), post: errorShape(400) });
add({ folder: 'Orders', name: 'Update order status - not found (404)', method: 'PATCH', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('staffToken'), path: [['id', '99999']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ status: 'CONFIRMED' }), post: errorShape(404) });
add({ folder: 'Orders', name: 'Update order status - disallowed transition (409)', method: 'PATCH', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '{{orderId}}']],
  headers: { 'Content-Type': 'application/json' }, body: jbody({ status: 'CONFIRMED' }),
  post: `pm.test('Status code is 409 or 403 (cancelled orders cannot transition)', function () {\n  pm.expect(pm.response.code).to.be.oneOf([403, 409]);\n});\n\npm.test('Error body follows the API error shape', function () {\n  pm.expect(pm.response.json()).to.include.keys('statusCode', 'message');\n});` });
add({ folder: 'Orders', name: 'Delete order - unauthenticated (401)', method: 'DELETE', url: '{{baseUrl}}/orders/:id', auth: 'noauth', path: [['id', '{{orderId}}']], post: errorShape(401) });
add({ folder: 'Orders', name: 'Delete order - customer forbidden (403)', method: 'DELETE', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('customerToken'), path: [['id', '{{orderId}}']], post: errorShape(403) });
add({ folder: 'Orders', name: 'Delete order - invalid id (400)', method: 'DELETE', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('staffToken'), path: [['id', 'abc']], post: errorShape(400) });
add({ folder: 'Orders', name: 'Delete order', method: 'DELETE', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('staffToken'), path: [['id', '{{orderId}}']],
  post: `${status(204)}\n\npm.test('Response body is empty', function () {\n  pm.expect(pm.response.text()).to.eql('');\n});` });
add({ folder: 'Orders', name: 'Delete order - idempotent second delete', method: 'DELETE', url: '{{baseUrl}}/orders/:id', auth: tokenAuth('staffToken'), path: [['id', '{{orderId}}']],
  post: `${status(204)}\n\npm.test('Second delete is idempotent with an empty body', function () {\n  pm.expect(pm.response.text()).to.eql('');\n});` });

// ===== Support =====
add({ folder: 'Support', name: 'Create support message', method: 'POST', url: '{{baseUrl}}/support-messages', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' },
  body: jbody({ message: 'My delivery has not arrived.', customerName: 'Postman Tester', phone: '0911223344' }),
  post: `${status(201)}\n\npm.test('Support message has id, status, triage, createdAt', function () {\n  const m = pm.response.json();\n  pm.expect(m).to.include.keys('id', 'status', 'triage', 'createdAt');\n  pm.expect(m.id).to.be.a('string').and.not.empty;\n  pm.expect(m.status).to.be.a('string');\n});\n\nconst msg = pm.response.json();\nif (msg.id) {\n  pm.environment.set('supportMessageId', msg.id);\n}` });
add({ folder: 'Support', name: 'Create support message - invalid body (400)', method: 'POST', url: '{{baseUrl}}/support-messages', auth: 'noauth',
  headers: { 'Content-Type': 'application/json' }, body: jbody({ message: '' }), post: errorShape(400) });
add({ folder: 'Support', name: 'Get support message', method: 'GET', url: '{{baseUrl}}/support-messages/:id', auth: 'noauth', path: [['id', '{{supportMessageId}}']],
  post: `${status(200)}\n\npm.test('Support message matches the created one', function () {\n  const m = pm.response.json();\n  pm.expect(m).to.include.keys('id', 'status', 'triage', 'createdAt');\n  pm.expect(m.id).to.eql(pm.environment.get('supportMessageId'));\n});` });
add({ folder: 'Support', name: 'Get support message - not found (404)', method: 'GET', url: '{{baseUrl}}/support-messages/:id', auth: 'noauth', path: [['id', 'does-not-exist']], post: errorShape(404) });

// ===== Uploads =====
const imgBody = { type: 'formdata', content: [{ key: 'image', type: 'file', src: '../../../addis-eats-api/fixtures/sample.png' }] };
const imgShape = `pm.test('Upload response has image URLs', function () {\n  const b = pm.response.json();\n  pm.expect(Object.keys(b).length).to.be.above(0);\n  pm.expect(JSON.stringify(b)).to.match(/thumb|url|image/i);\n});`;
for (const [kind, idVar, label] of [['restaurants', 'restaurantId', 'restaurant'], ['dishes', 'createdDishId', 'dish']]) {
  add({ folder: 'Uploads', name: `Upload ${label} image - unauthenticated (401)`, method: 'POST', url: `{{baseUrl}}/${kind}/:id/image`, auth: 'noauth', path: [['id', `{{${idVar}}}`]], body: imgBody, post: errorShape(401) });
  add({ folder: 'Uploads', name: `Upload ${label} image - customer forbidden (403)`, method: 'POST', url: `{{baseUrl}}/${kind}/:id/image`, auth: tokenAuth('customerToken'), path: [['id', `{{${idVar}}}`]], body: imgBody, post: errorShape(403) });
  add({ folder: 'Uploads', name: `Upload ${label} image - not found (404)`, method: 'POST', url: `{{baseUrl}}/${kind}/:id/image`, auth: tokenAuth('restaurantToken'), path: [['id', '99999']], body: imgBody, post: errorShape(404) });
  add({ folder: 'Uploads', name: `Upload ${label} image - missing file (400)`, method: 'POST', url: `{{baseUrl}}/${kind}/:id/image`, auth: tokenAuth('restaurantToken'), path: [['id', `{{${idVar}}}`]],
    body: { type: 'formdata', content: [{ key: 'note', type: 'text', value: 'no file attached' }] }, post: errorShape(400) });
  add({ folder: 'Uploads', name: `Upload ${label} image`, method: 'POST', url: `{{baseUrl}}/${kind}/:id/image`, auth: tokenAuth('restaurantToken'), path: [['id', `{{${idVar}}}`]], body: imgBody,
    post: `${status(201)}\n\n${imgShape}` });
}

// ---------- emit ----------
const FOLDER_ORDER = ['Auth', 'System', 'Restaurants', 'Dishes', 'Orders', 'Support', 'Uploads'];
const slug = (s) => s.replace(/[\\/:*?"<>|]/g, '-');

function emit(r, order) {
  const lines = [];
  lines.push('$kind: http-request');
  if (slug(r.name) !== r.name) lines.push(`name: ${q(r.name)}`);
  lines.push(`method: ${r.method}`);
  lines.push(`url: ${q(r.url)}`);
  lines.push(`order: ${order}`);
  if (r.auth === 'noauth') lines.push('auth:\n  type: noauth');
  else if (r.auth && r.auth !== 'inherit') {
    lines.push('auth:', `  type: ${r.auth.type}`, '  credentials:');
    for (const c of r.auth.credentials) lines.push(`    - key: ${c.key}`, `      value: ${q(c.value)}`);
  }
  if (r.headers) { lines.push('headers:'); for (const [k, v] of Object.entries(r.headers)) lines.push(`  ${k}: ${q(v)}`); }
  if (r.query) { lines.push('queryParams:'); for (const [k, v] of r.query) lines.push(`  - key: ${k}`, `    value: ${q(v)}`); }
  if (r.path) { lines.push('pathVariables:'); for (const [k, v] of r.path) lines.push(`  - key: ${k}`, `    value: ${q(v)}`); }
  if (r.body) {
    lines.push('body:', `  type: ${r.body.type}`, '  content:');
    if (r.body.type === 'json') { lines[lines.length - 1] = '  content: |-'; lines.push(block(r.body.content, 4)); }
    else for (const c of r.body.content) {
      lines.push(`    - key: ${c.key}`, `      type: ${c.type}`);
      if (c.type === 'file') lines.push(`      src: ${q(c.src)}`); else lines.push(`      value: ${q(c.value)}`);
    }
  }
  lines.push('scripts:');
  if (r.pre) lines.push('  - type: http:beforeRequest', '    language: text/javascript', '    code: |-', block(r.pre, 6));
  lines.push('  - type: http:afterResponse', '    language: text/javascript', '    code: |-', block(r.post, 6));
  return lines.join('\n') + '\n';
}

const counters = {};
for (const r of reqs) {
  const dir = join(ROOT, r.folder);
  mkdirSync(join(dir, '.resources'), { recursive: true });
  counters[r.folder] = (counters[r.folder] ?? 0) + 1000;
  writeFileSync(join(dir, `${slug(r.name)}.request.yaml`), emit(r, counters[r.folder]));
}
FOLDER_ORDER.forEach((f, i) => {
  writeFileSync(join(ROOT, f, '.resources', 'definition.yaml'), `$kind: collection\nname: ${f}\norder: ${(i + 1) * 1000}\n`);
});
console.log(`Wrote ${reqs.length} requests into ${ROOT}`);
