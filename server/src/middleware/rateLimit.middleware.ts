import { FastifyRequest, FastifyReply } from 'fastify';
import { getRedisClient, isRedisMockActive } from '../config/redis.js';
import { RateLimitError } from '../utils/errors.js';

interface RateLimitOptions {
  windowMs: number;      // Time window in milliseconds
  maxRequests: number;   // Max requests per window
  keyPrefix?: string;    // Redis key prefix
}

/**
 * Create a rate limiting middleware using Redis sliding window
 */
export function createRateLimiter(options: RateLimitOptions) {
  const { windowMs, maxRequests, keyPrefix = 'rl' } = options;

  return async function rateLimitMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const now = Date.now();
    
    if (isRedisMockActive()) {
      reply.header('X-RateLimit-Limit', maxRequests);
      reply.header('X-RateLimit-Remaining', maxRequests);
      reply.header('X-RateLimit-Reset', Math.ceil((now + windowMs) / 1000));
      return;
    }

    const redis = getRedisClient();
    const identifier = request.user?.userId || request.ip;
    const key = `${keyPrefix}:${identifier}`;
    const windowStart = now - windowMs;

    // Use Redis sorted set for sliding window
    const pipeline = redis.pipeline();
    pipeline.zremrangebyscore(key, 0, windowStart);
    pipeline.zadd(key, now.toString(), `${now}-${Math.random()}`);
    pipeline.zcard(key);
    pipeline.pexpire(key, windowMs);

    const results = await pipeline.exec();
    const requestCount = results?.[2]?.[1] as number;

    // Set rate limit headers
    reply.header('X-RateLimit-Limit', maxRequests);
    reply.header('X-RateLimit-Remaining', Math.max(0, maxRequests - requestCount));
    reply.header('X-RateLimit-Reset', Math.ceil((now + windowMs) / 1000));

    if (requestCount > maxRequests) {
      const retryAfter = Math.ceil(windowMs / 1000);
      reply.header('Retry-After', retryAfter);
      throw new RateLimitError(retryAfter);
    }
  };
}

// Pre-configured rate limiters
export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,    // 1 minute
  maxRequests: 100,        // 100 requests per minute
  keyPrefix: 'rl:api',
});

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  maxRequests: 20,             // 20 auth attempts per 15 min
  keyPrefix: 'rl:auth',
});

export const analysisRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,    // 1 minute
  maxRequests: 10,         // 10 analyses per minute
  keyPrefix: 'rl:analysis',
});
