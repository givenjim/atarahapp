import type { Request, Response } from 'express';
import { noStoreMiddleware } from './no-store.middleware';

function fakeRes(initial?: string): { res: Response; headers: Record<string, string> } {
  const headers: Record<string, string> = initial ? { 'cache-control': initial } : {};
  const res = {
    getHeader: (k: string) => headers[k.toLowerCase()],
    setHeader: (k: string, v: string) => {
      headers[k.toLowerCase()] = v;
    },
  } as unknown as Response;
  return { res, headers };
}

describe('noStoreMiddleware', () => {
  it('sets no-store when no handler has chosen a policy', () => {
    const { res, headers } = fakeRes();
    const next = jest.fn();
    noStoreMiddleware({} as Request, res, next);
    expect(headers['cache-control']).toBe('no-store');
    expect(next).toHaveBeenCalled();
  });

  it('leaves an existing Cache-Control alone', () => {
    const { res, headers } = fakeRes('public, max-age=60');
    noStoreMiddleware({} as Request, res, jest.fn());
    expect(headers['cache-control']).toBe('public, max-age=60');
  });
});
