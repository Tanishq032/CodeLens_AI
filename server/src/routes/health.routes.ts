import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance): Promise<void> {
  // Basic health check
  fastify.get('/api/health', async (_request, _reply) => {
    return {
      status: 'healthy',
      service: 'codelens-ai',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: '1.0.0',
    };
  });

  // Detailed readiness check (verifies DB + Redis)
  fastify.get('/api/health/ready', async (_request, reply) => {
    const checks: Record<string, { status: string; latencyMs?: number; error?: string }> = {};

    // Check PostgreSQL
    try {
      const { prisma } = await import('../config/database.js');
      const start = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      checks.database = { status: 'healthy', latencyMs: Date.now() - start };
    } catch (err: any) {
      checks.database = { status: 'unhealthy', error: err.message };
    }

    // Check Redis
    try {
      const { getRedisClient } = await import('../config/redis.js');
      const redis = getRedisClient();
      const start = Date.now();
      await redis.ping();
      checks.redis = { status: 'healthy', latencyMs: Date.now() - start };
    } catch (err: any) {
      checks.redis = { status: 'unhealthy', error: err.message };
    }

    const allHealthy = Object.values(checks).every((c) => c.status === 'healthy');

    reply.status(allHealthy ? 200 : 503).send({
      status: allHealthy ? 'ready' : 'not_ready',
      checks,
      timestamp: new Date().toISOString(),
    });
  });
}
