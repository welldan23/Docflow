/**
 * Abstraction over external AI/API vendors (OCR, transcription, translation, background removal).
 * Tools depend on these interfaces, never on a vendor SDK, so vendors can be swapped or mocked.
 */
export type ProviderKind = 'ocr' | 'transcription' | 'translation' | 'background-removal';

export interface ProviderCallOptions {
  signal?: AbortSignal;
}

export interface Provider<TRequest, TResponse> {
  readonly name: string;
  readonly kind: ProviderKind;
  execute(request: TRequest, options?: ProviderCallOptions): Promise<TResponse>;
}
