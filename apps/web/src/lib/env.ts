import { loadEnv, serverEnvSchema } from '@docflow/config';
import type { ServerEnv } from '@docflow/config';

let cached: ServerEnv | undefined;

/** Validated server environment. Throws a readable error listing invalid variable names. */
export function getServerEnv(): ServerEnv {
  cached ??= loadEnv(serverEnvSchema);
  return cached;
}
