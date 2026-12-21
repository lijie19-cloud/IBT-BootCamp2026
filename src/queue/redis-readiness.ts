import { Redis } from 'ioredis';

export async function checkRedisReadiness(url: string): Promise<void> {
  const client = new Redis(url, {
    lazyConnect: true,
    enableOfflineQueue: false,
    retryStrategy: () => null,
    connectTimeout: 3000,
    commandTimeout: 3000,
    maxRetriesPerRequest: 0,
  });
  // The connection promise carries the failure to the caller.
  client.on('error', () => {});
  try {
    await client.connect();
    await client.ping();
  } catch {
    const address = new URL(url);
    const endpoint = `${address.hostname}:${address.port || '6379'}`;
    throw new Error(
      `Redis is unavailable at ${endpoint}. Start it with "docker compose up -d redis" ` +
      'or set REDIS_URL to a reachable Redis instance.',
    );
  } finally {
    client.disconnect();
  }
}
