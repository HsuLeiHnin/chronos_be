import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';
import { config } from '../config/app.config';
import { AppError } from './error.middleware';

export interface AuthRequest extends Request {
  userId?: string;
}

export async function authenticate(req: AuthRequest, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError(401, 'Authentication required'));
    return;
  }

  const token = authHeader.substring(7);
  let userId: string;
  let tokenVersion: number;

  try {
    const payload = jwt.verify(token, config.jwtSecret);

    if (typeof payload === 'string' || typeof payload.userId !== 'string' || typeof payload.tv !== 'number') {
      next(new AppError(401, 'Invalid or expired token'));
      return;
    }

    userId = payload.userId;
    tokenVersion = payload.tv;
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
    return;
  }

  try {
    // A signed token is not enough: the account must still exist and the token
    // must be from the current session generation (it changes on password reset).
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { tokenVersion: true } });

    if (!user || user.tokenVersion !== tokenVersion) {
      next(new AppError(401, 'Invalid or expired token'));
      return;
    }

    req.userId = userId;
    next();
  } catch (error) {
    next(error);
  }
}
