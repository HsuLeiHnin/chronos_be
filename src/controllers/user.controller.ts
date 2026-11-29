import { Response } from 'express';
import { z } from 'zod';
import { UserService } from '../services/user.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { parseBody } from '../utils/validate';

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(1, 'cannot be empty').max(100).optional(),
    email: z.email('must be a valid email').optional(),
    currentPassword: z.string().max(128).optional(),
  })
  .refine((value) => value.name !== undefined || value.email !== undefined, 'Send a name or an email to change');

export class UserController {
  private userService = new UserService();

  async getProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const user = await this.userService.getProfile(req.userId);
      res.json({ success: true, user });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async updateProfile(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const input = parseBody(updateProfileSchema, req.body);

      const user = await this.userService.updateProfile(req.userId, input);
      res.json({ success: true, user });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async uploadAvatar(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const user = await this.userService.setAvatar(req.userId, req.file);
      res.json({ success: true, user });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async getAvatar(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const avatar = await this.userService.getAvatar(req.userId);

      // `no-cache` still lets the app keep a copy, but it must check it first (ETag).
      res.set({ 'Content-Type': avatar.contentType, 'Cache-Control': 'private, no-cache' });
      res.send(Buffer.from(avatar.data));
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async deleteAvatar(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      await this.userService.removeAvatar(req.userId);
      res.json({ success: true, message: 'Profile picture removed' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async deleteAccount(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      await this.userService.deleteAccount(req.userId);
      res.json({ success: true, message: 'Account deleted successfully' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
