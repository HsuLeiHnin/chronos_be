import { Request, Response, NextFunction } from 'express';
import { config } from '../config/app.config';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

type HttpError = Error & { statusCode?: number; status?: number };

export function errorHandler(err: HttpError, _req: Request, res: Response, _next: NextFunction): void {
  const status = err.statusCode ?? err.status;
  const isClientError = typeof status === 'number' && status >= 400 && status < 500;

  // Our own errors carry messages written for users. Client errors from
  // libraries (for example malformed JSON) are safe too. Anything else, such as
  // a database or code error, may contain internals and stays server-side.
  const isSafe = err instanceof AppError || isClientError;

  if (!isSafe) {
    console.error('Unhandled error:', err);
  }

  if (config.nodeEnv === 'development') {
    res.status(isSafe ? status! : 500).json({
      success: false,
      message: err.message || 'Internal Server Error',
      stack: err.stack,
    });
    return;
  }

  res.status(isSafe ? status! : 500).json({
    success: false,
    message: isSafe ? err.message : 'Internal Server Error',
  });
}
