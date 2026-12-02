const buckets = new Map();

export function resetRateLimitBuckets() {
  buckets.clear();
}

export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 20,
  keyPrefix = 'rl',
  message = 'Too many requests. Please wait a few minutes before trying again.',
} = {}) {
  return (req, res, next) => {
    if (process.env.DISABLE_RATE_LIMIT === '1') {
      return next();
    }

    const fwd = req.headers['x-forwarded-for'];
    const clientIp = Array.isArray(fwd)
      ? fwd[0]
      : typeof fwd === 'string' && fwd.trim()
        ? fwd.split(',')[0].trim()
        : req.ip || req.socket?.remoteAddress || 'unknown';

    const now = Date.now();
    const key = `${keyPrefix}:${clientIp}`;
    const entry = buckets.get(key);

    if (!entry || now >= entry.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - 1)));
      return next();
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({ error: message, retryAfterSeconds: retryAfterSec });
    }

    // Periodic lazy cleanup to prevent unbounded growth in long-lived servers
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (now >= v.resetAt) buckets.delete(k);
      }
    }

    return next();
  };
}
