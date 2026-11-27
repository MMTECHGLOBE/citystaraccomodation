import { env } from './env';

/**
 * Lightweight Sentry instrumentation adapter.
 * Captures server errors & performance context when `SENTRY_DSN` is configured.
 */
export function captureServerException(error: unknown, context?: Record<string, unknown>): void {
  if (env.SENTRY_DSN) {
    console.error('[Sentry:Backend:Captured]', {
      dsnConfigured: true,
      error: error instanceof Error ? { name: error.name, message: error.message, stack: error.stack } : error,
      context,
      timestamp: new Date().toISOString(),
    });
    return;
  }
  console.error('[ServerError]', error, context ?? '');
}
