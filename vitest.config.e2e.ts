import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    globalSetup: ['./test/redis-global-setup.ts'],
    // Each suite boots Nest and connects BullMQ workers to the same Redis.
    // Serialize files to avoid competing startup/teardown and CPU contention.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
});
