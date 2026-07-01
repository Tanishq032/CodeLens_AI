import { FastifyInstance } from 'fastify';
import { logger } from '../config/logger.js';

export async function webhookRoutes(fastify: FastifyInstance): Promise<void> {
  // GitHub Webhook receiver (for future CI/CD auto-analysis)
  fastify.post('/api/webhooks/github', async (request, reply) => {
    const event = request.headers['x-github-event'] as string;
    const payload = request.body as any;

    logger.info({ event, repo: payload?.repository?.full_name }, 'GitHub webhook received');

    switch (event) {
      case 'push':
        // Future: trigger re-analysis on push to default branch
        logger.info('Push event received — auto re-analysis not yet implemented');
        break;

      case 'pull_request':
        // Future: auto-generate PR explanation
        logger.info('PR event received — auto PR explanation not yet implemented');
        break;

      default:
        logger.debug({ event }, 'Unhandled webhook event');
    }

    reply.status(200).send({ received: true });
  });
}
