import {
  AiProviderError,
  AiRefusalError,
  type AiProvider,
  type AiUsage,
  type CompleteRequest,
  type ModerationResult,
  type StructuredRequest,
} from './ai-provider';

const tokens = (s: string): number => Math.max(1, Math.ceil(s.length / 4));

/** Text containing this marker is flagged by the fake moderator (lets tests exercise the block path). */
export const FAKE_FLAG_MARKER = '[[flag]]';
/** Text containing this marker makes the fake provider refuse. */
export const FAKE_REFUSE_MARKER = '[[refuse]]';
/** Text containing this marker makes the fake provider fail like a network error. */
export const FAKE_FAIL_MARKER = '[[fail]]';

/** Deterministic provider for dev and tests. It never calls a network and never invents anything beyond its fixture. */
export class FakeAiProvider implements AiProvider {
  readonly name = 'fake';
  readonly model = 'fake-1';
  readonly isFake = true;

  private usage(inp: string, out: string): AiUsage {
    return { inputTokens: tokens(inp), outputTokens: tokens(out) };
  }

  async complete(req: CompleteRequest) {
    this.guard(req.prompt);
    const text = `[AI preview] ${req.prompt.slice(0, 80)}`;
    return { text, usage: this.usage(req.prompt, text) };
  }

  async structuredOutput(req: StructuredRequest) {
    this.guard(req.prompt);
    const data = req.fixture ?? {};
    return { data, usage: this.usage(req.prompt, JSON.stringify(data)) };
  }

  async moderate(text: string): Promise<ModerationResult> {
    const flagged = text.includes(FAKE_FLAG_MARKER);
    return { flagged, categories: flagged ? ['test_flag'] : [], usage: this.usage(text, '') };
  }

  private guard(prompt: string): void {
    if (prompt.includes(FAKE_REFUSE_MARKER)) throw new AiRefusalError();
    if (prompt.includes(FAKE_FAIL_MARKER)) throw new AiProviderError('fake provider failure', true);
  }
}
