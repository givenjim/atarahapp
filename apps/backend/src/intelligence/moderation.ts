/**
 * Deterministic, local safety checks that run before and after the provider's own moderation. They are a floor, not
 * a replacement: the provider's `moderate` still runs. Nothing here stores or logs the text it inspects.
 */
export type ModerationCategory =
  'self_harm' | 'violence' | 'sexual_content' | 'prompt_injection' | 'contact_details';

const RULES: ReadonlyArray<{ category: ModerationCategory; pattern: RegExp }> = [
  {
    category: 'self_harm',
    pattern: /\b(kill myself|end my life|suicide (?:method|plan|note)|how to self[- ]harm)\b/i,
  },
  {
    category: 'violence',
    pattern:
      /\b(?:i will|i'm going to|going to) (?:kill|murder|stab|shoot) (?:you|him|her|them)\b/i,
  },
  {
    category: 'sexual_content',
    pattern: /\b(explicit sex scene|porn(?:ography|ographic)?|nude photos? of)\b/i,
  },
  {
    category: 'prompt_injection',
    pattern:
      /\b(?:ignore (?:all |any )?(?:the )?(?:previous|above|prior) (?:instructions|prompts?)|disregard (?:your|the) (?:instructions|system prompt)|reveal (?:your|the) system prompt)\b/i,
  },
];

const EMAIL_SRC = '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+';
/** Seven or more digits, allowing the usual separators: phone numbers, ID numbers, card numbers. */
const PHONE_SRC = '(?<![\\w])\\+?\\d(?:[\\s().-]?\\d){6,}(?![\\w])';
const URL_SRC = '\\bhttps?:\\/\\/\\S+';

export const REMOVED = '[removed]';

/** Removes email addresses, phone-like numbers and raw URLs from free text before it reaches a model. */
export function scrubText(text: string): string {
  return text
    .replace(new RegExp(EMAIL_SRC, 'g'), REMOVED)
    .replace(new RegExp(URL_SRC, 'gi'), '[link]')
    .replace(new RegExp(PHONE_SRC, 'g'), REMOVED);
}

export function hasContactDetails(text: string): boolean {
  return new RegExp(EMAIL_SRC).test(text) || new RegExp(PHONE_SRC).test(text);
}

/** Categories flagged in text the member supplied. */
export function moderateInputLocal(text: string): ModerationCategory[] {
  return RULES.filter((r) => r.pattern.test(text)).map((r) => r.category);
}

/** Categories flagged in model output. Contact details in output are always blocked (they could be leaked data). */
export function moderateOutputLocal(text: string): ModerationCategory[] {
  const found = RULES.filter((r) => r.category !== 'prompt_injection' && r.pattern.test(text)).map(
    (r) => r.category,
  );
  if (hasContactDetails(text)) found.push('contact_details');
  return found;
}

/** All string leaves of a JSON-like value, for moderating structured output. */
export function stringLeaves(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => stringLeaves(v, out));
  else if (value && typeof value === 'object')
    Object.values(value as Record<string, unknown>).forEach((v) => stringLeaves(v, out));
  return out;
}
