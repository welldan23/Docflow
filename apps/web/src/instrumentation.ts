/** Runs once when the server starts: fail fast on a broken configuration instead of at first request. */
export async function register() {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.NEXT_PHASE !== 'phase-production-build'
  ) {
    const { getServerEnv } = await import('./lib/env');
    getServerEnv();
  }
}
