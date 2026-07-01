import { EventEmitter } from 'events';

// Global stores for in-memory queueing and caching
const queueProcessors = new Map<string, (job: any) => Promise<any>>();
const queueEventsMap = new Map<string, EventEmitter[]>();
const jobsDb = new Map<string, any>();
const cacheStore = new Map<string, string>();

// ── Mock Redis Client ──────────────────────────────────────────
export class MockRedis extends EventEmitter {
  constructor(url?: string, options?: any) {
    super();
    // Simulate connection event loop ticks
    setImmediate(() => {
      this.emit('connect');
      this.emit('ready');
    });
  }

  async ping(): Promise<string> {
    return 'PONG';
  }

  async get(key: string): Promise<string | null> {
    return cacheStore.get(key) || null;
  }

  async set(key: string, value: string, ...args: any[]): Promise<string> {
    cacheStore.set(key, value);
    return 'OK';
  }

  async del(key: string): Promise<number> {
    const deleted = cacheStore.delete(key);
    return deleted ? 1 : 0;
  }

  async quit(): Promise<string> {
    return 'OK';
  }

  async disconnect(): Promise<void> {}
}

// ── Mock BullMQ classes ─────────────────────────────────────────
export class Queue {
  name: string;
  constructor(name: string, options?: any) {
    this.name = name;
  }

  async add(name: string, data: any, opts?: any): Promise<any> {
    const jobId = opts?.jobId || Math.random().toString(36).substring(7);
    const job = {
      id: jobId,
      name,
      data,
      opts,
      progress: 0,
      log: [],
    };
    jobsDb.set(jobId, job);

    // Asynchronously execute the registered worker
    setImmediate(async () => {
      const processor = queueProcessors.get(this.name);
      if (processor) {
        try {
          const result = await processor(job);
          // Emit completed to all registered events
          const listeners = queueEventsMap.get(this.name) || [];
          for (const listener of listeners) {
            listener.emit('completed', { jobId, result });
          }
        } catch (error: any) {
          const listeners = queueEventsMap.get(this.name) || [];
          for (const listener of listeners) {
            listener.emit('failed', { jobId, failedReason: error.message || String(error) });
          }
        }
      }
    });

    return job;
  }

  async getJob(jobId: string): Promise<any> {
    return jobsDb.get(jobId);
  }
}

export class Worker extends EventEmitter {
  name: string;
  constructor(name: string, processor: any, options?: any) {
    super();
    this.name = name;
    queueProcessors.set(name, processor);
  }
}

export class QueueEvents extends EventEmitter {
  name: string;
  constructor(name: string, options?: any) {
    super();
    this.name = name;
    const listeners = queueEventsMap.get(name) || [];
    listeners.push(this);
    queueEventsMap.set(name, listeners);
  }
}

export { Job } from 'bullmq';
