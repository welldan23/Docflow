import { loadEnv, workerEnvSchema } from '@docflow/config';
import { createLogger } from '@docflow/core';
import { createRegistry } from './registry';
import { startWorker } from './worker';

const env = loadEnv(workerEnvSchema);
const logger = createLogger({ service: 'docflow-worker', level: env.LOG_LEVEL });
const registry = createRegistry();

const { close } = startWorker({
  redisUrl: env.REDIS_URL,
  concurrency: env.WORKER_CONCURRENCY,
  registry,
  logger,
});
logger.info({ tools: registry.list(), concurrency: env.WORKER_CONCURRENCY }, 'worker started');

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'shutting down');
  await close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
