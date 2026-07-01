import Redis from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { isRedisMockActive } from '../config/redis.js';
import { MockRedis } from '../config/redis-mock.js';

class CacheService {
  private client: Redis;

  constructor() {
    if (isRedisMockActive()) {
      logger.info('CacheService: using MockRedis client');
      this.client = new MockRedis() as any;
    } else {
      this.client = new Redis(env.REDIS_URL, {
        maxRetriesPerRequest: null,
        retryStrategy(times) {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
      });

      this.client.on('error', (err) => {
        logger.error({ err }, 'Redis Cache Error');
      });

      this.client.on('connect', () => {
        logger.info('Redis Cache connected successfully');
      });
    }
  }

  public getClient(): Redis {
    return this.client;
  }

  public async get<T>(key: string): Promise<T | null> {
    try {
      const data = await this.client.get(key);
      if (!data) return null;
      return JSON.parse(data) as T;
    } catch (error) {
      logger.error({ err: error, key }, 'Error getting cache key');
      return null;
    }
  }

  public async set(key: string, value: any, ttlSeconds?: number): Promise<boolean> {
    try {
      const data = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.set(key, data, 'EX', ttlSeconds);
      } else {
        await this.client.set(key, data);
      }
      return true;
    } catch (error) {
      logger.error({ err: error, key }, 'Error setting cache key');
      return false;
    }
  }

  public async del(key: string): Promise<boolean> {
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      logger.error({ err: error, key }, 'Error deleting cache key');
      return false;
    }
  }

  public async generateKey(prefix: string, identifier: string): Promise<string> {
    return `${prefix}:${identifier}`;
  }
}

export const cacheService = new CacheService();
