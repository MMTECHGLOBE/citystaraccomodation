import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(10000),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),

  // Supabase Auth & Admin
  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid https URL'),
  SUPABASE_ANON_KEY: z.string().min(10, 'SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // PostgreSQL
  DATABASE_URL: z.string().min(10, 'DATABASE_URL is required'),
  DIRECT_URL: z.string().optional(),

  // Payments (Phase 4)
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),

  // Notifications (Phase 4)
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default('"City Star Hotel & Suites" <reservations@citystarhotel.com>'),
  SMS_PROVIDER: z.enum(['mock', 'termii', 'twilio']).default('mock'),
  TERMII_API_KEY: z.string().optional(),
  TERMII_SENDER_ID: z.string().default('CityStar'),

  // Monitoring (Phase 6)
  SENTRY_DSN: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    console.error(`[Env] Invalid backend environment configuration:\n${details}`);
    throw new Error('Backend environment validation failed. Check backend/.env against backend/.env.example.');
  }
  return parsed.data;
}

export const env = loadEnv();
