import { PrismaClient } from '@prisma/client';
import { env } from './env';

declare global {
  // eslint-disable-next-line no-var
  var __travelViewPrisma: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  global.__travelViewPrisma ??
  new PrismaClient({
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.NODE_ENV !== 'production') {
  global.__travelViewPrisma = prisma;
}

export async function checkDatabaseHealth(): Promise<{
  status: 'connected' | 'disconnected';
  latencyMs: number;
  error?: string;
}> {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      status: 'connected',
      latencyMs: Date.now() - start,
    };
  } catch (err) {
    return {
      status: 'disconnected',
      latencyMs: Date.now() - start,
      error: err instanceof Error ? err.message : 'Database connection failed',
    };
  }
}

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}
