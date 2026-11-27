import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors';
import { errorResponse } from '../utils/api-response';
import { env } from '../config/env';
import { captureServerException } from '../config/sentry';

export function errorHandler(
  err: Error | AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json(errorResponse(err.code, err.message, err.details));
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json(
        errorResponse('DUPLICATE_RESOURCE', 'A record with this unique value already exists.', {
          target: err.meta?.target,
        })
      );
      return;
    }
    if (err.code === 'P2003') {
      res.status(400).json(
        errorResponse('FOREIGN_KEY_VIOLATION', 'Referenced record does not exist.', {
          field: err.meta?.field_name,
        })
      );
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json(errorResponse('NOT_FOUND', 'Requested record was not found.'));
      return;
    }
  }

  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json(errorResponse('INVALID_JSON', 'Malformed JSON payload received.'));
    return;
  }

  captureServerException(err, { path: _req.originalUrl, method: _req.method });

  const message =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal server error occurred.'
      : err.message || 'Internal Server Error';

  res
    .status(500)
    .json(
      errorResponse(
        'INTERNAL_SERVER_ERROR',
        message,
        env.NODE_ENV === 'development' ? { stack: err.stack } : undefined
      )
    );
}

export function notFoundHandler(req: Request, res: Response): void {
  res
    .status(404)
    .json(errorResponse('ROUTE_NOT_FOUND', `Cannot ${req.method} ${req.originalUrl}`));
}
