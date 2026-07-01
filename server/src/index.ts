// ─── CodeLens AI — Server Entry Point ──────────────────────────
// Fastify server with Apollo GraphQL, WebSocket, CORS, and routes
// ────────────────────────────────────────────────────────────────

import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { ApolloServer } from '@apollo/server';
import fastifyApollo, { fastifyApolloDrainPlugin, fastifyApolloHandler } from '@as-integrations/fastify';

import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { prisma, closePrisma } from './config/database.js';
import { getRedisClient, closeRedis } from './config/redis.js';
import { typeDefs } from './graphql/schema.js';
import { resolvers } from './graphql/resolvers/index.js';
import { buildContext } from './graphql/context.js';
import { healthRoutes } from './routes/health.routes.js';
import { authRoutes } from './routes/auth.routes.js';
import { webhookRoutes } from './routes/webhook.routes.js';
import { pluginRegistry } from './plugins/registry.js';
import { initializePlugins } from './plugins/index.js';
import './workers/analysis.worker.js';

async function bootstrap() {
  // ── Create Fastify instance ─────────────────────────────
  const app = Fastify({
    logger: false, // We use our own pino logger
    trustProxy: true,
  });

  // ── Register CORS ───────────────────────────────────────
  await app.register(cors, {
    origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // ── Register WebSocket ──────────────────────────────────
  await app.register(websocket);

  // ── Global error handler ────────────────────────────────
  app.setErrorHandler((error, request, reply) => {
    const statusCode = (error as any).statusCode || 500;
    const code = (error as any).code || 'INTERNAL_ERROR';

    logger.error(
      {
        err: error,
        statusCode,
        method: request.method,
        url: request.url,
      },
      'Request error'
    );

    reply.status(statusCode).send({
      error: {
        code,
        message: error.message,
        ...(env.NODE_ENV === 'development' && { stack: error.stack }),
      },
    });
  });

  // ── Apollo GraphQL Server ───────────────────────────────
  const apollo = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [fastifyApolloDrainPlugin(app)],
    formatError: (formattedError, error: any) => {
      logger.error({ graphqlError: formattedError }, 'GraphQL error');
      const originalError = error?.originalError || error;
      const code = originalError?.code || formattedError.extensions?.code || 'INTERNAL_SERVER_ERROR';
      return {
        ...formattedError,
        message: originalError?.message || formattedError.message,
        extensions: {
          ...formattedError.extensions,
          code,
        },
      };
    },
  });

  await apollo.start();

  // Register Apollo with Fastify
  await app.register(fastifyApollo(apollo), {
    context: async (request: any) => buildContext(request),
  } as any);

  // ── Register REST Routes ────────────────────────────────
  await app.register(healthRoutes);
  await app.register(authRoutes);
  await app.register(webhookRoutes);

  // ── WebSocket route for analysis progress ───────────────
  app.get('/ws', { websocket: true }, (socket: any, _request: any) => {
    logger.info('WebSocket client connected');

    socket.on('message', (message: any) => {
      try {
        const data = JSON.parse(message.toString());
        logger.debug({ wsMessage: data }, 'WebSocket message received');

        // Handle subscription to analysis progress
        if (data.type === 'subscribe' && data.analysisId) {
          logger.info({ analysisId: data.analysisId }, 'Client subscribed to analysis progress');
          // TODO: Subscribe to Redis pub/sub for analysis updates (Phase 2)
        }
      } catch {
        logger.warn('Invalid WebSocket message received');
      }
    });

    socket.on('close', () => {
      logger.info('WebSocket client disconnected');
    });
  });

  // ── Initialize infrastructure ───────────────────────────
  try {
    // Test database connection
    await prisma.$queryRaw`SELECT 1`;
    logger.info('✅ PostgreSQL connected');

    // Test Redis connection
    const redis = getRedisClient();
    await redis.ping();
    logger.info('✅ Redis connected');

    // Initialize plugins
    initializePlugins();

    // Log registered plugins
    logger.info(
      { pluginCount: pluginRegistry.size },
      '📦 Plugin registry initialized'
    );
  } catch (error) {
    logger.error({ error }, '❌ Failed to connect to infrastructure');
    process.exit(1);
  }

  // ── Start server ────────────────────────────────────────
  try {
    const address = await app.listen({
      port: env.PORT,
      host: '0.0.0.0',
    });

    logger.info(`
╔══════════════════════════════════════════════════╗
║           🔬 CodeLens AI Server                  ║
║──────────────────────────────────────────────────║
║  API:        ${address.padEnd(35)}║
║  GraphQL:    ${(address + '/graphql').padEnd(35)}║
║  WebSocket:  ${('ws://localhost:' + env.PORT + '/ws').padEnd(35)}║
║  Health:     ${(address + '/api/health').padEnd(35)}║
║  Env:        ${env.NODE_ENV.padEnd(35)}║
╚══════════════════════════════════════════════════╝
    `);
  } catch (error) {
    logger.error({ error }, 'Failed to start server');
    process.exit(1);
  }

  // ── Graceful shutdown ───────────────────────────────────
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Shutting down gracefully...');

    await app.close();
    await apollo.stop();
    await closePrisma();
    await closeRedis();

    logger.info('Server shut down successfully');
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  // Handle unhandled rejections
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'Unhandled rejection');
  });

  process.on('uncaughtException', (error) => {
    logger.fatal({ error }, 'Uncaught exception');
    process.exit(1);
  });
}

bootstrap().catch((error) => {
  logger.fatal({ error }, 'Bootstrap failed');
  process.exit(1);
});
