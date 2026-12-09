import { ProcessorRegistry, createLogger } from '@docflow/core';
import type { Processor, ProcessingJobData } from '@docflow/core';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createJobHandler } from './handler';
import { createRegistry } from './registry';

const logger = createLogger({ service: 'test', level: 'silent' });

const processor: Processor<{ quality: number }> = {
  tool: 'image-compressor',
  optionsSchema: z.object({ quality: z.number().min(1).max(100) }),
  process: async ({ options }, ctx) => {
    await ctx.reportProgress(50);
    return { outputs: [], metadata: { quality: options.quality } };
  },
};

const jobData = (over: Partial<ProcessingJobData> = {}): ProcessingJobData => ({
  jobId: 'job-1',
  tool: 'image-compressor',
  inputs: [],
  options: { quality: 80 },
  ...over,
});

describe('createRegistry', () => {
  it('starts empty in Phase 1', () => {
    expect(createRegistry().list()).toEqual([]);
  });
});

describe('createJobHandler', () => {
  it('runs the processor and reports progress', async () => {
    const registry = new ProcessorRegistry().register(processor);
    const updateProgress = vi.fn(async () => undefined);
    const result = await createJobHandler({ registry, logger })({
      id: 'q1',
      data: jobData(),
      updateProgress,
    });
    expect(result.metadata).toEqual({ quality: 80 });
    expect(updateProgress).toHaveBeenCalledWith(50);
  });

  it('fails on invalid options', async () => {
    const registry = new ProcessorRegistry().register(processor);
    await expect(
      createJobHandler({ registry, logger })({
        data: jobData({ options: { quality: 500 } }),
        updateProgress: async () => undefined,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('fails when no processor is registered for the tool', async () => {
    await expect(
      createJobHandler({ registry: new ProcessorRegistry(), logger })({
        data: jobData(),
        updateProgress: async () => undefined,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('rejects unknown tool ids', async () => {
    await expect(
      createJobHandler({ registry: new ProcessorRegistry(), logger })({
        data: jobData({ tool: 'bogus' as never }),
        updateProgress: async () => undefined,
      }),
    ).rejects.toThrow(/Unknown tool/);
  });
});
