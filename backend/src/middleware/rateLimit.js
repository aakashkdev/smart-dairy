import { AppError } from './errorHandler.js';

const buckets = new Map();

export function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 20, keyPrefix = 'rl' } = {}) {
  return (req, _res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === 'true') {
      return next();
    }
    const now = Date.now();
    const ip = req.ip || req.headers['x-forwarded-for'] || 'local';
    const key = `${keyPrefix}:${ip}`;
    const entry = buckets.get(key);

    if (!entry || entry.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      const mins = Math.ceil((entry.resetAt - now) / 60000);
      return next(
        new AppError(
          `Bahut zyada requests bheji gayi hain. Kripya ${mins} minute baad dobara koshish karein.`,
          429,
          'RATE_LIMITED'
        )
      );
    }
    return next();
  };
}

export function clearRateLimits() {
  buckets.clear();
}
