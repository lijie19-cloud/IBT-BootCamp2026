import { randomBytes } from 'node:crypto';

const accessSecret = process.env.ACCESS_TOKEN_SECRET;
const refreshSecret = process.env.REFRESH_TOKEN_SECRET;

if (process.env.NODE_ENV === 'production' && (!accessSecret || !refreshSecret)) {
  throw new Error('ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be configured in production');
}
if (accessSecret && refreshSecret && accessSecret === refreshSecret) {
  throw new Error('Access and refresh token secrets must be different');
}

// Keep local development runnable without committing credentials. Production
// deployments should always provide stable, independently generated secrets.
export const ACCESS_TOKEN_SECRET = accessSecret ?? randomBytes(32).toString('hex');
export const REFRESH_TOKEN_SECRET = refreshSecret ?? randomBytes(32).toString('hex');
