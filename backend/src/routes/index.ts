import { Router } from 'express';
import { authRouter } from './auth.routes';
import { meRouter } from './me.routes';
import { staffRouter } from './staff.routes';
import { branchesRouter } from './branches.routes';
import { healthRouter } from './health.routes';
import { availabilityRouter } from './availability.routes';
import { bookingsRouter } from './bookings.routes';
import { paymentsRouter, webhooksRouter } from './payments.routes';
import { opsRouter } from './operations.routes';
import { settingsRouter } from './settings.routes';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/me', meRouter);
apiRouter.use('/staff', staffRouter);
apiRouter.use('/branches', branchesRouter);
apiRouter.use('/availability', availabilityRouter);
apiRouter.use('/bookings', bookingsRouter);
apiRouter.use('/payments', paymentsRouter);
apiRouter.use('/webhooks', webhooksRouter);
apiRouter.use('/ops', opsRouter);
apiRouter.use('/settings', settingsRouter);
