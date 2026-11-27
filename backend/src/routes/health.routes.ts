import { Router, Request, Response } from 'express';
import { checkDatabaseHealth } from '../config/prisma';
import { env } from '../config/env';
import { successResponse } from '../utils/api-response';

export const healthRouter = Router();

healthRouter.get('/', async (_req: Request, res: Response) => {
  const db = await checkDatabaseHealth();
  const isHealthy = db.status === 'connected';

  res.status(isHealthy ? 200 : 503).json(
    successResponse({
      status: isHealthy ? 'healthy' : 'degraded',
      service: 'travelview-multi-branch-api',
      version: '2.0.0',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database: db,
    })
  );
});
