import { Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  AppError,
  ProcessorRegistry,
  TOOL_IDS,
  TOOL_TIERS,
  buildHealthReport,
  createLogger,
  isToolId,
  runProcessor,
  toErrorResponse,
} from './index';
import type { Processor, ProcessorContext } from './index';

const ctx = (): ProcessorContext => ({
  logger: createLogger({ service: 'test', level: 'silent' }),
  signal: new AbortController().signal,
  reportProgress: () => undefined,
});

const echo: Processor<{ n: number }> = {
  tool: 'pdf-compressor',
  optionsSchema: z.object({ n: z.number().int().positive() }),
  process: async ({ inputs, options }) => ({ outputs: inputs, metadata: { n: options.n } }),
};

describe('tools', () => {
  it('declares exactly the eight MVP tools, each with a tier', () => {
    expect(TOOL_IDS).toHaveLength(8);
    for (const id of TOOL_IDS) expect(TOOL_TIERS[id]).toMatch(/^(basic|ai)$/);
  });
  it('isToolId guards unknown values', () => {
    expect(isToolId('ocr')).toBe(true);
    expect(isToolId('nope')).toBe(false);
    expect(isToolId(42)).toBe(false);
  });
});

describe('errors', () => {
  it('maps AppError to its HTTP status and body', () => {
    const { status, body } = toErrorResponse(new AppError('RATE_LIMITED', 'Slow down'));
    expect(status).toBe(429);
    expect(body.error).toEqual({ code: 'RATE_LIMITED', message: 'Slow down' });
  });
  it('hides internal error details', () => {
    const { status, body } = toErrorResponse(new Error('db password is hunter2'));
    expect(status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('hunter2');
  });
});

describe('logger', () => {
  it('writes structured JSON and redacts secrets', () => {
    let out = '';
    const sink = new Writable({
      write(chunk, _enc, cb) {
        out += chunk.toString();
        cb();
      },
    });
    createLogger({ service: 'svc', level: 'info' }, sink).info(
      { apiKey: 'sk-secret', jobId: 'j1' },
      'hello',
    );
    const line = JSON.parse(out) as Record<string, unknown>;
    expect(line.service).toBe('svc');
    expect(line.jobId).toBe('j1');
    expect(line.apiKey).toBe('[REDACTED]');
    expect(out).not.toContain('sk-secret');
  });
});

describe('ProcessorRegistry / runProcessor', () => {
  it('runs a registered processor with validated options', async () => {
    const registry = new ProcessorRegistry().register(echo);
    const result = await runProcessor(
      registry,
      { jobId: 'j', tool: 'pdf-compressor', inputs: [], options: { n: 3 } },
      ctx(),
    );
    expect(result.metadata).toEqual({ n: 3 });
  });
  it('rejects invalid options with VALIDATION_ERROR', async () => {
    const registry = new ProcessorRegistry().register(echo);
    await expect(
      runProcessor(
        registry,
        { jobId: 'j', tool: 'pdf-compressor', inputs: [], options: { n: -1 } },
        ctx(),
      ),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
  it('throws NOT_FOUND for an unregistered tool', async () => {
    await expect(
      runProcessor(
        new ProcessorRegistry(),
        { jobId: 'j', tool: 'ocr', inputs: [], options: {} },
        ctx(),
      ),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
  it('refuses duplicate registration', () => {
    expect(() => new ProcessorRegistry().register(echo).register(echo)).toThrow(
      /already registered/,
    );
  });
});

describe('buildHealthReport', () => {
  it('computes uptime from start time', () => {
    const startedAt = new Date('2026-01-01T00:00:00Z');
    const report = buildHealthReport({
      service: 'web',
      version: '1.0.0',
      startedAt,
      now: new Date('2026-01-01T00:01:30Z'),
    });
    expect(report).toMatchObject({ status: 'ok', service: 'web', uptimeSeconds: 90 });
  });
});
