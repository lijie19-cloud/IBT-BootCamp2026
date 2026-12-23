import { randomUUID } from 'node:crypto';

const base = process.env.API_URL ?? 'http://localhost:3000';
const requestId = randomUUID();
async function post(path, body, headers = {}) {
  const response = await fetch(base + '/api/v1' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(path + ' returned ' + response.status);
  return response.json();
}
const session = await post('/auth/login', {
  email: 'customer.one@example.test',
  password: 'CustomerOne-D62-Test!',
});
const order = await post('/orders', {
  restaurantId: 1, customerName: 'Hana Tesfaye', area: 'Bole',
  teleBirrNumber: '0912345678', lines: [{ dishId: 1, quantity: 2 }],
}, { authorization: 'Bearer ' + session.accessToken, 'x-request-id': requestId });
console.log(JSON.stringify({ requestId, orderId: order.id }));
