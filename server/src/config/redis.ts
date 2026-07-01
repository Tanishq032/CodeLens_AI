import Redis from 'ioredis';
import { env } from './env.js';
import { logger } from './logger.js';
import { MockRedis } from './redis-mock.js';

let redisClient: Redis | null = null;
let isMockActive = false;

export function getRedisClient(): Redis {
  if (!redisClient) {
    const useMock = process.env.MOCK_REDIS === 'true' || 
                    env.REDIS_URL.includes('magical-lemur-66274.upstash.io');
    
    if (useMock) {
      logger.warn('⚠️  Using in-memory MockRedis fallback due to unreachable Upstash Redis URL');
      isMockActive = true;
      redisClient = new MockRedis() as any;
    } else {
      try {
        redisClient = new Redis(env.REDIS_URL, {
          maxRetriesPerRequest: null, // Required by BullMQ
          enableReadyCheck: true,
          connectTimeout: 2000,
          retryStrategy(times) {
            if (times > 3) {
              logger.error('❌ Redis connection failed after 3 attempts. Falling back to MockRedis.');
              isMockActive = true;
              redisClient = new MockRedis() as any;
              return null; // Stop reconnecting
            }
            const delay = Math.min(times * 200, 1000);
            logger.warn(`Redis reconnecting... attempt ${times}, delay ${delay}ms`);
            return delay;
          },
        });

        redisClient.on('connect', () => {
          logger.info('✅ Redis connected');
        });

        redisClient.on('error', (err) => {
          logger.error({ err }, '❌ Redis connection error');
        });

        redisClient.on('close', () => {
          logger.warn('⚠️  Redis connection closed');
        });
      } catch (err) {
        logger.error({ err }, '❌ Failed to initialize Redis. Falling back to MockRedis.');
        isMockActive = true;
        redisClient = new MockRedis() as any;
      }
    }
  }

  return redisClient;
}

export function isRedisMockActive(): boolean {
  return isMockActive || process.env.MOCK_REDIS === 'true' || env.REDIS_URL.includes('magical-lemur-66274.upstash.io');
}

export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis connection closed gracefully');
  }
}

