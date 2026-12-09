import type { z } from 'zod';
import { AppError } from './errors';
import type { Logger } from './logger';
import type { ToolId } from './tools';

/** Queue names shared by the web app (producer) and the worker (consumer). */
export const QUEUE_NAMES = { processing: 'docflow-processing' } as const;

export const JOB_STATUSES = ['queued', 'processing', 'completed', 'failed', 'cancelled'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** Reference to an object in S3-compatible storage. Never contains credentials or public URLs. */
export interface StoredFileRef {
  key: string;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}

/** Payload placed on the queue. Must stay JSON-serialisable. */
export interface ProcessingJobData {
  jobId: string;
  tool: ToolId;
  userId?: string;
  inputs: StoredFileRef[];
  options: unknown;
}

export interface ProcessingResult {
  outputs: StoredFileRef[];
  metadata?: Record<string, unknown>;
}

export interface ProcessorContext {
  logger: Logger;
  signal: AbortSignal;
  reportProgress: (percent: number) => void | Promise<void>;
}

/** Every tool implements this one interface so the worker can run them uniformly. */
export interface Processor<TOptions = unknown> {
  readonly tool: ToolId;
  readonly optionsSchema: z.ZodType<TOptions>;
  process(
    input: { jobId: string; inputs: StoredFileRef[]; options: TOptions },
    ctx: ProcessorContext,
  ): Promise<ProcessingResult>;
}

export class ProcessorRegistry {
  private readonly processors = new Map<ToolId, Processor<never>>();

  register<T>(processor: Processor<T>): this {
    if (this.processors.has(processor.tool)) {
      throw new Error(`Processor already registered for tool "${processor.tool}"`);
    }
    this.processors.set(processor.tool, processor as unknown as Processor<never>);
    return this;
  }

  has(tool: ToolId): boolean {
    return this.processors.has(tool);
  }

  get(tool: ToolId): Processor<unknown> {
    const processor = this.processors.get(tool);
    if (!processor) throw new AppError('NOT_FOUND', `No processor registered for tool "${tool}"`);
    return processor as unknown as Processor<unknown>;
  }

  list(): ToolId[] {
    return [...this.processors.keys()];
  }
}

/** Validate options against the tool's schema, then run the processor. */
export async function runProcessor(
  registry: ProcessorRegistry,
  job: ProcessingJobData,
  ctx: ProcessorContext,
): Promise<ProcessingResult> {
  const processor = registry.get(job.tool);
  const parsed = processor.optionsSchema.safeParse(job.options);
  if (!parsed.success) {
    throw new AppError('VALIDATION_ERROR', 'Invalid processing options', {
      details: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  return processor.process({ jobId: job.jobId, inputs: job.inputs, options: parsed.data }, ctx);
}
