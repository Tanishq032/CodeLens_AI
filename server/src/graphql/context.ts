import { FastifyRequest } from 'fastify';
import { PrismaClient } from '@prisma/client';
import { prisma } from '../config/database.js';
import { extractBearerToken, verifyAccessToken, TokenPayload } from '../utils/jwt.js';
import { logger, Logger } from '../config/logger.js';

export interface GraphQLContext {
  prisma: PrismaClient;
  user: TokenPayload | null;
  logger: Logger;
}

/**
 * Build the GraphQL context for each request.
 * Extracts and verifies JWT token if present.
 */
export async function buildContext(request: FastifyRequest): Promise<GraphQLContext> {
  let user: TokenPayload | null = null;

  const token = extractBearerToken(request.headers.authorization);
  if (token) {
    try {
      user = verifyAccessToken(token);
    } catch {
      // Invalid token — continue as unauthenticated
    }
  }

  return {
    prisma,
    user,
    logger,
  };
}
