import { ProcessorRegistry } from '@docflow/core';

/**
 * Central place where tool processors get registered.
 * Phase 1 ships it empty on purpose; each tool adds one line here in Phase 6.
 */
export function createRegistry(): ProcessorRegistry {
  return new ProcessorRegistry();
}
