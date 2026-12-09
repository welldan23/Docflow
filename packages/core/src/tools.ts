/** The eight MVP tools. Add new IDs here first; the type system then guides the rest. */
export const TOOL_IDS = [
  'pdf-converter',
  'pdf-compressor',
  'image-compressor',
  'image-resizer',
  'background-remover',
  'ocr',
  'audio-transcription',
  'document-translation',
] as const;

export type ToolId = (typeof TOOL_IDS)[number];

/** Whether a tool runs locally (free) or calls an external provider (metered). */
export type ToolTier = 'basic' | 'ai';

export const TOOL_TIERS: Record<ToolId, ToolTier> = {
  'pdf-converter': 'basic',
  'pdf-compressor': 'basic',
  'image-compressor': 'basic',
  'image-resizer': 'basic',
  'background-remover': 'ai',
  ocr: 'ai',
  'audio-transcription': 'ai',
  'document-translation': 'ai',
};

export function isToolId(value: unknown): value is ToolId {
  return typeof value === 'string' && (TOOL_IDS as readonly string[]).includes(value);
}
