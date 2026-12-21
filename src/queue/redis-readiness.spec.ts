import { beforeEach, describe, expect, it, vi } from 'vitest';

const redis = vi.hoisted(() => ({
  connect: vi.fn(),
  ping: vi.fn(),
  disconnect: vi.fn(),
  on: vi.fn(),
}));

vi.mock('ioredis', () => ({
  Redis: class {
    connect = redis.connect;
    ping = redis.ping;
    disconnect = redis.disconnect;
    on = redis.on;
  },
}));

import { checkRedisReadiness } from './redis-readiness.js';

describe('Redis startup check', () => {
  beforeEach(() => vi.resetAllMocks());

  it('pings Redis and closes the probe connection', async () => {
    await checkRedisReadiness('redis://127.0.0.1:6379');
    expect(redis.ping).toHaveBeenCalledOnce();
    expect(redis.disconnect).toHaveBeenCalledOnce();
  });

  it('reports a useful error without exposing credentials', async () => {
    redis.connect.mockRejectedValue(new Error('connection refused'));
    await expect(checkRedisReadiness('redis://user:secret@localhost:6380'))
      .rejects.toThrow('Redis is unavailable at localhost:6380');
    expect(redis.disconnect).toHaveBeenCalledOnce();
  });
});
