import { z } from 'zod';

/** Empty strings (common in .env files) are treated as "not set". */
const optionalSecret = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v.trim() === '' ? undefined : v));

const booleanString = z.enum(['true', 'false']).transform((v) => v === 'true');

const baseShape = {
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1).default('us-east-1'),
  S3_BUCKET: z.string().min(3),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: booleanString.default(false),
  OCR_PROVIDER_API_KEY: optionalSecret,
  TRANSCRIPTION_PROVIDER_API_KEY: optionalSecret,
  TRANSLATION_PROVIDER_API_KEY: optionalSecret,
  BACKGROUND_REMOVAL_PROVIDER_API_KEY: optionalSecret,
};

/** Environment for the Next.js web app (HTTP layer). */
export const serverEnvSchema = z.object({
  ...baseShape,
  APP_URL: z.url(),
  AUTH_SECRET: z.string().min(32, 'AUTH_SECRET must be at least 32 characters'),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(500).default(50),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(60),
});

/** Environment for the background worker. Does not need auth or HTTP settings. */
export const workerEnvSchema = z.object({
  ...baseShape,
  WORKER_CONCURRENCY: z.coerce.number().int().min(1).max(32).default(2),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export class EnvValidationError extends Error {
  readonly issues: string[];
  constructor(issues: string[]) {
    super(`Invalid environment configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

/**
 * Validate an environment object against a schema.
 * Error messages list variable names only, never their values (avoids leaking secrets into logs).
 */
export function loadEnv<S extends z.ZodType>(
  schema: S,
  source: Record<string, string | undefined> = process.env,
): z.infer<S> {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
    );
  }
  return result.data;
}
