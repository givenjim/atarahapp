import type { NextFunction, Request, Response } from 'express';

/**
 * Security finding F-08: API responses can carry personal data, so by default no shared cache or browser may store them.
 * A handler that wants caching sets its own `Cache-Control` and wins, because it runs after this middleware.
 */
export function noStoreMiddleware(_req: Request, res: Response, next: NextFunction): void {
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
  next();
}
