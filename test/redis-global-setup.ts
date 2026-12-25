import { appConfig } from '../src/config/configuration.js';
import { checkRedisReadiness } from '../src/queue/redis-readiness.js';

export default async function setupRedisPrerequisite(): Promise<void> {
  // Fail once with an actionable error before Nest creates BullMQ workers.
  await checkRedisReadiness(appConfig.redisUrl);
}
