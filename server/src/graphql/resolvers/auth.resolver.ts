import { GraphQLContext } from '../context.js';
import { AuthenticationError } from '../../utils/errors.js';

export const authResolvers = {
  Query: {
    me: async (_: any, __: any, context: GraphQLContext) => {
      if (!context.user) return null;

      return context.prisma.user.findUnique({
        where: { id: context.user.userId },
        include: {
          repositories: {
            orderBy: { lastAnalyzedAt: 'desc' },
            take: 10,
          },
        },
      });
    },
  },

  Mutation: {
    refreshToken: async (_: any, args: { refreshToken: string }, context: GraphQLContext) => {
      const { verifyRefreshToken, generateTokenPair } = await import('../../utils/jwt.js');

      try {
        const payload = verifyRefreshToken(args.refreshToken);

        const storedToken = await context.prisma.refreshToken.findUnique({
          where: { token: args.refreshToken },
        });

        if (!storedToken || storedToken.expiresAt < new Date()) {
          throw new AuthenticationError('Invalid or expired refresh token');
        }

        // Rotate tokens
        await context.prisma.refreshToken.delete({ where: { id: storedToken.id } });

        const tokens = generateTokenPair({
          userId: payload.userId,
          email: payload.email,
          role: payload.role,
        });

        await context.prisma.refreshToken.create({
          data: {
            token: tokens.refreshToken,
            userId: payload.userId,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          },
        });

        const user = await context.prisma.user.findUnique({
          where: { id: payload.userId },
        });

        return {
          ...tokens,
          user,
        };
      } catch (error) {
        throw new AuthenticationError('Invalid refresh token');
      }
    },
  },

  User: {
    repositories: (parent: any, _: any, context: GraphQLContext) => {
      return context.prisma.repository.findMany({
        where: { userId: parent.id },
        orderBy: { lastAnalyzedAt: 'desc' },
      });
    },

    recentAnalyses: (parent: any, _: any, context: GraphQLContext) => {
      return context.prisma.analysis.findMany({
        where: { userId: parent.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { repository: true },
      });
    },
  },
};
