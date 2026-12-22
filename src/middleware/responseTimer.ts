import { NextFunction, Request, Response } from 'express';
import { performance } from 'perf_hooks';

/**
 * Logs the response time of every request to the console, in milliseconds.
 * Also exposes the value in the X-Response-Time header.
 */
export function responseTimer(log: (line: string) => void = console.log) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const start = performance.now();
    const originalEnd = res.end.bind(res);

    res.end = ((...args: Parameters<typeof res.end>) => {
      if (!res.headersSent) {
        res.setHeader('X-Response-Time', `${(performance.now() - start).toFixed(2)}ms`);
      }
      const elapsed = (performance.now() - start).toFixed(2);
      log(`[timing] ${req.method} ${req.originalUrl} ${res.statusCode} - ${elapsed} ms`);
      return originalEnd(...args);
    }) as typeof res.end;

    next();
  };
}
