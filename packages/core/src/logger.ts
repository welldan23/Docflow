import { pino } from 'pino';
import type { Logger } from 'pino';

export type { Logger };

export interface LoggerOptions {
  service: string;
  level?: string;
}

/** Field paths that must never appear in logs. */
const REDACT_PATHS = [
  'password',
  'token',
  'authorization',
  'apiKey',
  'secret',
  '*.password',
  '*.token',
  '*.authorization',
  '*.apiKey',
  '*.secret',
  'req.headers.authorization',
  'req.headers.cookie',
];

/** Structured JSON logger with secret redaction. */
export function createLogger(options: LoggerOptions, destination?: NodeJS.WritableStream): Logger {
  const config = {
    level: options.level ?? 'info',
    base: { service: options.service },
    redact: { paths: REDACT_PATHS, censor: '[REDACTED]' },
    timestamp: pino.stdTimeFunctions.isoTime,
  };
  return destination ? pino(config, destination) : pino(config);
}
