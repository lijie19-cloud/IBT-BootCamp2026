import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const environmentName = process.argv[2] ?? 'Local';
const key = environmentName.toLowerCase();
if (!['local', 'staging'].includes(key)) throw new Error('Choose Local or Staging.');
const envFile = path.join(root, 'postman', 'environments', `${key}.json`);
const exampleFile = path.join(root, 'postman', 'environments', `${key}.example.json`);
let environment;
try {
  environment = JSON.parse(readFileSync(envFile, 'utf8'));
} catch {
  environment = JSON.parse(readFileSync(exampleFile, 'utf8'));
}
const values = new Map(environment.values.map((item) => [item.key, item]));
const readValue = (name) => values.get(name)?.value ?? '';
if (!values.has('api_mode')) {
  const mode = { key: 'api_mode', value: key === 'local' ? 'local' : 'production', type: 'default', enabled: true };
  environment.values.push(mode);
  values.set('api_mode', mode);
}

if (key === 'local') {
  const seed = readFileSync(path.join(root, 'src', 'auth', 'users.seed.ts'), 'utf8');
  const users = [...seed.matchAll(/email:\s*'([^']+)',\s*password:\s*'([^']+)'/g)].map((match) => ({ email: match[1], password: match[2] }));
  const customer = users.find((user) => user.email === 'customer.one@example.test');
  const staff = users.find((user) => user.email === 'staff@example.test');
  if (!customer || !staff) throw new Error('Could not find the seeded customer and staff fixtures.');
  if (!readValue('customer_email')) values.get('customer_email').value = customer.email;
  if (!readValue('customer_password')) values.get('customer_password').value = customer.password;
  if (!readValue('staff_email')) values.get('staff_email').value = staff.email;
  if (!readValue('staff_password')) values.get('staff_password').value = staff.password;
  if (!readValue('base_url')) values.get('base_url').value = 'http://localhost:3000';
  if (!readValue('api_mode')) values.get('api_mode').value = 'local';
} else if (!readValue('base_url') || !readValue('customer_email') || !readValue('customer_password') || !readValue('staff_email') || !readValue('staff_password')) {
  throw new Error('Complete postman/environments/staging.json from staging.example.json before running Staging.');
} else if (!readValue('api_mode')) {
  values.get('api_mode').value = 'production';
}

mkdirSync(path.dirname(envFile), { recursive: true });
writeFileSync(envFile, `${JSON.stringify(environment, null, 2)}\n`);
if (process.argv.includes('--prepare-only')) {
  console.log(`Prepared the ignored ${environmentName} Postman environment.`);
  process.exit(0);
}
const reports = path.join(root, 'postman', 'reports');
mkdirSync(reports, { recursive: true });
const collection = path.join(root, 'postman', 'collections', 'addis-eats.collection.json');
const report = path.join(reports, `${key}-newman-report.html`);
const result = spawnSync(process.execPath, [
  path.join(root, 'node_modules', 'newman', 'bin', 'newman.js'),
  'run', collection,
  '--environment', envFile,
  '--reporters', 'cli,htmlextra',
  '--reporter-htmlextra-export', report,
], { cwd: root, stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
