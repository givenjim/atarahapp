export interface AiUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface CompleteRequest {
  system: string;
  prompt: string;
  maxTokens: number;
}

export interface StructuredRequest extends CompleteRequest {
  /** Name of the single tool/function the model must call. */
  schemaName: string;
  /** JSON Schema of the output. */
  jsonSchema: Record<string, unknown>;
  /** Canned answer. Read by the fake provider only; real providers ignore it. */
  fixture?: unknown;
}

export interface ModerationResult {
  flagged: boolean;
  categories: string[];
  usage: AiUsage;
}

/**
 * The only door to a model. Adapters hold no member data and never write anywhere; they take text in and give text or
 * JSON back. Implementations throw `AiRefusalError` when the model declines and `AiProviderError` on any transport,
 * timeout or protocol failure (messages must never contain the API key or the prompt).
 */
export interface AiProvider {
  /** `anthropic` or `fake`. */
  readonly name: string;
  readonly model: string;
  /** True for the deterministic test provider; the app labels such output "AI preview (test mode)". */
  readonly isFake: boolean;
  complete(req: CompleteRequest): Promise<{ text: string; usage: AiUsage }>;
  structuredOutput(req: StructuredRequest): Promise<{ data: unknown; usage: AiUsage }>;
  moderate(text: string): Promise<ModerationResult>;
}

export class AiRefusalError extends Error {
  constructor() {
    super('The model declined the request.');
    this.name = 'AiRefusalError';
  }
}

export class AiProviderError extends Error {
  constructor(
    message: string,
    readonly retryable = false,
  ) {
    super(message);
    this.name = 'AiProviderError';
  }
}

export const AI_PROVIDER = Symbol('AI_PROVIDER');
