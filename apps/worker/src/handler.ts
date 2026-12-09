import { isToolId, runProcessor } from '@docflow/core';
import type { Logger, ProcessingJobData, ProcessingResult, ProcessorRegistry } from '@docflow/core';

export interface HandlerDeps {
  registry: ProcessorRegistry;
  logger: Logger;
}

export interface JobLike {
  id?: string | undefined;
  data: ProcessingJobData;
  updateProgress(progress: number): Promise<void>;
}

/** Queue-agnostic job handler. BullMQ wiring lives in worker.ts so this stays unit-testable. */
export function createJobHandler({ registry, logger }: HandlerDeps) {
  return async (
    job: JobLike,
    signal: AbortSignal = new AbortController().signal,
  ): Promise<ProcessingResult> => {
    const { jobId, tool } = job.data;
    if (!isToolId(tool)) throw new Error(`Unknown tool "${String(tool)}"`);
    const log = logger.child({ jobId, tool, queueJobId: job.id });
    const started = Date.now();
    log.info('job started');
    try {
      const result = await runProcessor(registry, job.data, {
        logger: log,
        signal,
        reportProgress: (p) => job.updateProgress(p),
      });
      log.info(
        { durationMs: Date.now() - started, outputs: result.outputs.length },
        'job completed',
      );
      return result;
    } catch (err) {
      log.error({ err, durationMs: Date.now() - started }, 'job failed');
      throw err;
    }
  };
}
