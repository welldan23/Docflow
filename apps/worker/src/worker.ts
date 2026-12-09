import { QUEUE_NAMES } from '@docflow/core';
import type { Logger, ProcessingJobData, ProcessorRegistry } from '@docflow/core';
import { Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { createJobHandler } from './handler';

export interface WorkerOptions {
  redisUrl: string;
  concurrency: number;
  registry: ProcessorRegistry;
  logger: Logger;
}

export function startWorker({ redisUrl, concurrency, registry, logger }: WorkerOptions) {
  // BullMQ requires maxRetriesPerRequest: null on its blocking connection.
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });
  const handle = createJobHandler({ registry, logger });

  const worker = new Worker<ProcessingJobData>(QUEUE_NAMES.processing, (job) => handle(job), {
    connection,
    concurrency,
  });
  worker.on('error', (err) => logger.error({ err }, 'worker error'));

  return {
    worker,
    async close() {
      await worker.close();
      connection.disconnect();
    },
  };
}
