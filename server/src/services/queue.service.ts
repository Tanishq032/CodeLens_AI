import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { isRedisMockActive } from '../config/redis.js';
import { Queue as MockQueue, QueueEvents as MockQueueEvents, MockRedis } from '../config/redis-mock.js';
import { Queue as RealQueue, QueueEvents as RealQueueEvents, Job } from 'bullmq';
import Redis from 'ioredis';

let QueueClass: any = RealQueue;
let QueueEventsClass: any = RealQueueEvents;
let connection: any;

if (isRedisMockActive()) {
  logger.info('QueueService: using MockQueue and MockRedis');
  QueueClass = MockQueue;
  QueueEventsClass = MockQueueEvents;
  connection = new MockRedis();
} else {
  connection = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
  });
}

export const ANALYSIS_QUEUE_NAME = 'repository-analysis';

export interface AnalysisJobData {
  repositoryId: string;
  userId: string;
  analysisId: string;
  url: string;
  depth: 'OVERVIEW' | 'STANDARD' | 'DEEP';
  requestedPlugins: string[];
}

class QueueService {
  public analysisQueue: any;
  public analysisQueueEvents: any;

  constructor() {
    this.analysisQueue = new QueueClass(ANALYSIS_QUEUE_NAME, {
      connection,
      defaultJobOptions: {
        attempts: env.QUEUE_MAX_RETRIES,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: {
          age: 3600 * 24, // Keep 24 hours
          count: 1000,
        },
        removeOnFail: {
          age: 3600 * 24 * 7, // Keep 7 days
        },
      },
    });

    this.analysisQueueEvents = new QueueEventsClass(ANALYSIS_QUEUE_NAME, { connection });

    this.analysisQueueEvents.on('completed', ({ jobId }) => {
      logger.info({ jobId }, 'Analysis job completed');
    });

    this.analysisQueueEvents.on('failed', ({ jobId, failedReason }) => {
      logger.error({ jobId, failedReason }, 'Analysis job failed');
    });
  }

  public async addAnalysisJob(data: AnalysisJobData): Promise<Job<AnalysisJobData, any, string>> {
    logger.info({ repositoryId: data.repositoryId }, 'Adding analysis job to queue');
    return this.analysisQueue.add('analyze', data, {
      jobId: data.analysisId, // Prevent duplicate jobs for the same analysis
    });
  }

  public async getJobStatus(jobId: string): Promise<Job | undefined> {
    return this.analysisQueue.getJob(jobId);
  }
}

export const queueService = new QueueService();
