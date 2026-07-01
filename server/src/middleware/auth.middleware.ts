import { FastifyRequest, FastifyReply } from 'fastify';
import { verifyAccessToken, extractBearerToken, TokenPayload } from '../utils/jwt.js';
import { AuthenticationError } from '../utils/errors.js';
import { logger } from '../config/logger.js';

declare module 'fastify' {
  interface FastifyRequest {
    user?: TokenPayload;
  }
}

/**
 * Authentication middleware — verifies JWT from Authorization header
 * and attaches decoded user payload to request
 */
export async function authMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const token = extractBearerToken(request.headers.authorization);

  if (!token) {
    throw new AuthenticationError('Missing or invalid Authorization header');
  }

  try {
    const payload = verifyAccessToken(token);
    request.user = payload;
  } catch (error) {
    logger.debug({ error }, 'Token verification failed');
    throw new AuthenticationError('Invalid or expired access token');
  }
}

/**
 * Optional auth middleware — attaches user if token is present, but doesn't require it
 */
export async function optionalAuthMiddleware(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  const token = extractBearerToken(request.headers.authorization);

  if (token) {
    try {
      const payload = verifyAccessToken(token);
      request.user = payload;
    } catch {
      // Token invalid, but that's ok for optional auth
      request.user = undefined;
    }
  }
}
