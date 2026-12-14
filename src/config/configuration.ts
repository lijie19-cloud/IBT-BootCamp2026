import { existsSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';

function loadDotEnv(): void {
  const file = resolve(process.cwd(), '.env');
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match || process.env[match[1]] !== undefined) continue;
    const raw = match[2].replace(/^(['"])(.*)\1$/, '$2');
    process.env[match[1]] = raw;
  }
}

loadDotEnv();

const env = process.env;
const nodeEnv = env.NODE_ENV ?? 'development';
const integer = (key: string, fallback: number, min: number, max: number): number => {
  const raw = env[key];
  if (raw === undefined || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(`${key} must be an integer from ${min} to ${max}`);
  }
  return value;
};
const url = (key: string, fallback: string, protocols: string[]): string => {
  const value = env[key] ?? fallback;
  try {
    if (!protocols.includes(new URL(value).protocol)) throw new Error();
  } catch {
    throw new Error(`${key} must be a valid ${protocols.join(' or ')} URL`);
  }
  return value;
};
const csv = (value: string): string[] => value.split(',').map((item) => item.trim()).filter(Boolean);
const corsOrigins = csv(env.CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000');
if (corsOrigins.length === 0) throw new Error('CORS_ORIGINS must contain at least one allowed origin');
for (const origin of corsOrigins) {
  try {
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin.replace(/\/$/, '')) throw new Error();
  } catch {
    throw new Error(`CORS_ORIGINS contains an invalid origin: ${origin}`);
  }
}

const accessSecret = env.ACCESS_TOKEN_SECRET?.trim() || undefined;
const refreshSecret = env.REFRESH_TOKEN_SECRET?.trim() || undefined;
const mailerMode = env.MAILER_MODE ?? 'console';
if (!['console', 'broken'].includes(mailerMode)) throw new Error('MAILER_MODE must be console or broken');
const logLevel = env.LOG_LEVEL ?? 'info';
if (!['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'].includes(logLevel)) {
  throw new Error('LOG_LEVEL must be a supported Pino level');
}
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV must be development, test, or production');
}
if (nodeEnv === 'production' && (!accessSecret || accessSecret.length < 32 || !refreshSecret || refreshSecret.length < 32)) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must each contain at least 32 characters in production');
}
if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different');
}

export const appConfig = Object.freeze({
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: integer('PORT', 3000, 1, 65535),
  logLevel,
  accessTokenSecret: accessSecret ?? randomBytes(32).toString('hex'),
  refreshTokenSecret: refreshSecret ?? randomBytes(32).toString('hex'),
  accessTokenTtlSeconds: integer('ACCESS_TOKEN_TTL_SECONDS', 900, 1, 86_400),
  corsOrigins,
  redisUrl: url('REDIS_URL', 'redis://127.0.0.1:6379', ['redis:', 'rediss:']),
  mailerMode,
  appUrl: url('APP_URL', 'http://localhost:3000', ['http:', 'https:']),
  uploadsDir: env.UPLOADS_DIR ?? resolve(process.cwd(), 'uploads'),
  slowDelayMs: integer('SLOW_DELAY_MS', 6000, 1, 10_000),
  aiProviderToken: env.AI_PROVIDER_TOKEN?.trim() ?? '',
  aiProviderUrl: url('AI_PROVIDER_URL', 'https://api.openai.com/v1/chat/completions', ['http:', 'https:']),
  aiModel: env.AI_MODEL ?? 'gpt-4o-mini',
});

export type AppConfig = typeof appConfig;
export const APP_CONFIG = Symbol('APP_CONFIG');
