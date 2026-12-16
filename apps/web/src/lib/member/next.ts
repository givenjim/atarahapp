/** Only same-site paths: a `next` parameter can never send a member to another origin. */
export const safeNext = (raw: string | null | undefined): string =>
  raw && /^\/(?!\/)[a-zA-Z0-9/_-]*$/.test(raw) ? raw : '/account';
