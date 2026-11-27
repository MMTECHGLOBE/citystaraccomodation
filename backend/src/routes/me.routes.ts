import { Router, Request, Response, NextFunction } from 'express';
import {
  getDashboardRouteForRole,
  getPermissionsForRole,
  MeResponse,
} from '@citystar/shared';
import { authenticateJwt, attachStaffProfile } from '../middleware/auth.middleware';
import { successResponse } from '../utils/api-response';
import { UnauthorizedError } from '../utils/errors';

export const meRouter = Router();

/**
 * GET /api/me
 * Verifies Supabase Bearer JWT, checks PostgreSQL `staff_profiles` (rejects with 403 if is_active === false),
 * and returns `{ user, staffProfile, permissions, defaultDashboard }`.
 */
meRouter.get(
  '/',
  authenticateJwt,
  attachStaffProfile,
  (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.authUser) {
        throw new UnauthorizedError('Authenticated user session is required.');
      }

      const staffProfile = req.staff ?? null;
      const permissions = staffProfile ? getPermissionsForRole(staffProfile.role) : [];
      const defaultDashboard = getDashboardRouteForRole(staffProfile?.role ?? null);

      const payload: MeResponse = {
        user: req.authUser,
        staffProfile,
        permissions,
        defaultDashboard,
      };

      res.json(successResponse(payload));
    } catch (err) {
      next(err);
    }
  }
);
