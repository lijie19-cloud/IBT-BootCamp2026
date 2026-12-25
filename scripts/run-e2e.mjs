import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { connect } from 'node:net';

if (existsSync('.env')) process.loadEnvFile('.env');
const url = new URL(process.env.REDIS_URL ?? 'redis://127.0.0.1:6379');
const reachable = await new Promise((resolve) => {
  const socket = connect({ host: url.hostname, port: Number(url.port || 6379) });
  socket.setTimeout(3000);
  const finish = (result) => { socket.destroy(); resolve(result); };
  socket.once('connect', () => finish(true));
  socket.once('error', () => finish(false));
  socket.once('timeout', () => finish(false));
});
if (!reachable) {
  console.error('Redis is unavailable. Start it with: docker compose up -d redis');
  console.error('Or set REDIS_URL to a reachable Redis instance, then retry.');
  process.exitCode = 1;
} else {
  const child = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', '--config', './vitest.config.e2e.ts', ...process.argv.slice(2)], { stdio: 'inherit' });
  child.on('exit', (code) => { process.exitCode = code ?? 1; });
  child.on('error', (error) => { console.error(error.message); process.exitCode = 1; });
}
