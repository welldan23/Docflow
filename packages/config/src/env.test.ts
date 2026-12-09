import { describe, expect, it } from 'vitest';
import { EnvValidationError, loadEnv, serverEnvSchema, workerEnvSchema } from './env';

const valid = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  REDIS_URL: 'redis://localhost:6379',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_BUCKET: 'docflow-dev',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'super-secret-value',
  APP_URL: 'http://localhost:3000',
  AUTH_SECRET: 'x'.repeat(32),
};

describe('loadEnv', () => {
  it('parses a valid server env and applies defaults', () => {
    const env = loadEnv(serverEnvSchema, valid);
    expect(env.NODE_ENV).toBe('development');
    expect(env.LOG_LEVEL).toBe('info');
    expect(env.MAX_UPLOAD_MB).toBe(50);
    expect(env.S3_FORCE_PATH_STYLE).toBe(false);
  });

  it('coerces numeric and boolean strings', () => {
    const env = loadEnv(serverEnvSchema, {
      ...valid,
      MAX_UPLOAD_MB: '25',
      S3_FORCE_PATH_STYLE: 'true',
    });
    expect(env.MAX_UPLOAD_MB).toBe(25);
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
  });

  it('treats empty optional API keys as undefined', () => {
    const env = loadEnv(serverEnvSchema, { ...valid, OCR_PROVIDER_API_KEY: '' });
    expect(env.OCR_PROVIDER_API_KEY).toBeUndefined();
  });

  it('rejects a short AUTH_SECRET', () => {
    expect(() => loadEnv(serverEnvSchema, { ...valid, AUTH_SECRET: 'short' })).toThrow(
      EnvValidationError,
    );
  });

  it('rejects a non-postgres DATABASE_URL', () => {
    expect(() =>
      loadEnv(serverEnvSchema, { ...valid, DATABASE_URL: 'mysql://localhost/db' }),
    ).toThrow(EnvValidationError);
  });

  it('reports every missing variable by name', () => {
    try {
      loadEnv(serverEnvSchema, {});
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(EnvValidationError);
      const issues = (err as EnvValidationError).issues.join('\n');
      expect(issues).toContain('DATABASE_URL');
      expect(issues).toContain('AUTH_SECRET');
    }
  });

  it('never leaks values of invalid variables in the error message', () => {
    try {
      loadEnv(serverEnvSchema, { ...valid, S3_SECRET_ACCESS_KEY: '', AUTH_SECRET: 'leaky-short' });
      expect.unreachable();
    } catch (err) {
      expect((err as Error).message).not.toContain('leaky-short');
    }
  });

  it('worker env does not require auth settings', () => {
    const env = loadEnv(workerEnvSchema, valid);
    expect(env.WORKER_CONCURRENCY).toBe(2);
  });
});
