import { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';
import { prisma } from '../config/database.js';
import { generateTokenPair } from '../utils/jwt.js';
import { logger } from '../config/logger.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

export async function authRoutes(fastify: FastifyInstance): Promise<void> {
  // ── Debug Login: Bypass OAuth in Development ────────────────
  if (env.NODE_ENV === 'development') {
    fastify.get('/api/auth/debug-login', async (_request, reply) => {
      const user = await prisma.user.upsert({
        where: { email: 'demo@codelens.ai' },
        update: {},
        create: {
          email: 'demo@codelens.ai',
          name: 'Demo User',
          role: 'USER',
        },
      });

      const tokens = generateTokenPair({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      await prisma.refreshToken.create({
        data: {
          token: tokens.refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      const params = new URLSearchParams({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });

      reply.redirect(`${env.CLIENT_URL}/auth/callback?${params.toString()}`);
    });
  }

  // ── GitHub OAuth: Redirect to GitHub ──────────────────────
  fastify.get('/api/auth/github', async (_request, reply) => {

    const params = new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      redirect_uri: env.GITHUB_CALLBACK_URL,
      scope: 'read:user user:email repo',
      state: crypto.randomUUID(),
    });

    reply.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  });

  // ── GitHub OAuth: Callback ────────────────────────────────
  fastify.get('/api/auth/github/callback', {
    preHandler: [authRateLimiter],
  }, async (request, reply) => {
    const { code } = request.query as { code: string };

    if (!code) {
      reply.redirect(`${env.CLIENT_URL}/auth/callback?error=missing_code`);
      return;
    }

    try {
      // Exchange code for GitHub access token
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });

      const tokenData = await tokenResponse.json() as any;

      if (tokenData.error) {
        logger.error({ error: tokenData.error }, 'GitHub OAuth token exchange failed');
        reply.redirect(`${env.CLIENT_URL}/auth/callback?error=token_exchange_failed`);
        return;
      }

      const githubAccessToken = tokenData.access_token;

      // Fetch GitHub user profile
      const userResponse = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${githubAccessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      const githubUser = await userResponse.json() as any;

      // Fetch user's email (may not be public)
      let email = githubUser.email;
      if (!email) {
        const emailsResponse = await fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${githubAccessToken}`,
            Accept: 'application/vnd.github.v3+json',
          },
        });
        const emails = await emailsResponse.json() as any[];
        const primary = emails.find((e: any) => e.primary && e.verified);
        email = primary?.email || emails[0]?.email;
      }

      // Upsert user in database
      const user = await prisma.user.upsert({
        where: { githubId: String(githubUser.id) },
        update: {
          name: githubUser.name || githubUser.login,
          avatarUrl: githubUser.avatar_url,
          githubToken: githubAccessToken,
          email: email || `${githubUser.login}@github.local`,
        },
        create: {
          email: email || `${githubUser.login}@github.local`,
          name: githubUser.name || githubUser.login,
          avatarUrl: githubUser.avatar_url,
          githubId: String(githubUser.id),
          githubToken: githubAccessToken,
        },
      });

      // Generate JWT tokens
      const tokens = generateTokenPair({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      // Store refresh token
      await prisma.refreshToken.create({
        data: {
          token: tokens.refreshToken,
          userId: user.id,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      });

      logger.info({ userId: user.id, githubLogin: githubUser.login }, 'User authenticated via GitHub OAuth');

      // Redirect to client with tokens
      const params = new URLSearchParams({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      });

      reply.redirect(`${env.CLIENT_URL}/auth/callback?${params.toString()}`);
    } catch (error) {
      logger.error({ error }, 'GitHub OAuth callback error');
      reply.redirect(`${env.CLIENT_URL}/auth/callback?error=server_error`);
    }
  });

  // ── Refresh Token ──────────────────────────────────────────
  fastify.post('/api/auth/refresh', async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken: string };

    if (!refreshToken) {
      reply.status(400).send({ error: 'Missing refresh token' });
      return;
    }

    try {
      const { verifyRefreshToken } = await import('../utils/jwt.js');
      const payload = verifyRefreshToken(refreshToken);

      // Verify refresh token exists in DB
      const storedToken = await prisma.refreshToken.findUnique({
        where: { token: refreshToken },
      });

      if (!storedToken || storedToken.expiresAt < new Date()) {
        reply.status(401).send({ error: 'Invalid or expired refresh token' });
        return;
      }

      // Delete old refresh token (rotation)
      try {
        await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      } catch (e: any) {
        if (e.code === 'P2025') {
          // Token already deleted (e.g. concurrent request race condition)
          reply.status(401).send({ error: 'Refresh token already consumed' });
          return;
        }
        throw e;
      }

      // Generate new token pair
      const tokens = generateTokenPair({
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
      });

      // Store new refresh token
      await prisma.refreshToken.create({
        data: {
          token: tokens.refreshToken,
          userId: payload.userId,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      reply.send(tokens);
    } catch (error) {
      reply.status(401).send({ error: 'Invalid refresh token' });
    }
  });

  // ── Get Current User ───────────────────────────────────────
  fastify.get('/api/auth/me', {
    preHandler: [authMiddleware],
  }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.user!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        githubId: true,
        role: true,
        createdAt: true,
      },
    });

    if (!user) {
      reply.status(404).send({ error: 'User not found' });
      return;
    }

    reply.send({ user });
  });

  // ── Logout ─────────────────────────────────────────────────
  fastify.post('/api/auth/logout', {
    preHandler: [authMiddleware],
  }, async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken?: string };

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken },
      });
    }

    // Delete all refresh tokens for this user (full logout)
    await prisma.refreshToken.deleteMany({
      where: { userId: request.user!.userId },
    });

    reply.send({ message: 'Logged out successfully' });
  });
}
