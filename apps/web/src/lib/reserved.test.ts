import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIXED_ROUTES, HANDLE_PATTERN, isProfileHandle, RESERVED_HANDLES } from './reserved';

const appDir = join(__dirname, '..', 'app');

describe('reserved handles', () => {
  it('rejects every fixed route and reserved word, accepts ordinary handles', () => {
    for (const word of FIXED_ROUTES) expect(isProfileHandle(word)).toBe(false);
    expect(isProfileHandle('nia_wairimu')).toBe(true);
    expect(isProfileHandle('ab')).toBe(false);
    expect(isProfileHandle('Nia')).toBe(false);
    expect(isProfileHandle('rss.xml')).toBe(false);
    expect(isProfileHandle('sign-in')).toBe(false);
  });

  it('covers every top-level folder of the app that could be a handle', () => {
    const folders = readdirSync(appDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('[') && !d.name.startsWith('.'))
      .map((d) => d.name)
      .filter((n) => HANDLE_PATTERN.test(n));
    for (const f of folders) expect(RESERVED_HANDLES.has(f), `${f} must be reserved`).toBe(true);
  });

  it('matches the backend list', () => {
    const src = readFileSync(
      join(__dirname, '..', '..', '..', 'backend', 'src', 'creative', 'handle.ts'),
      'utf8',
    );
    const block = src.slice(src.indexOf('RESERVED_HANDLES'), src.indexOf(']);', src.indexOf('RESERVED_HANDLES')));
    const backend = [...block.matchAll(/^\s+'([a-z0-9_]+)',/gm)].map((m) => m[1]!);
    expect(backend.length).toBeGreaterThan(30);
    for (const w of backend) expect(RESERVED_HANDLES.has(w), `${w} missing from web list`).toBe(true);
    for (const w of RESERVED_HANDLES) expect(backend.includes(w), `${w} missing from backend`).toBe(true);
  });
});
