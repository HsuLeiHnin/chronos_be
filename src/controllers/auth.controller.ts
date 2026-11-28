import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { AppError } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';
import { z } from 'zod';
import { parseBody, passwordSchema } from '../utils/validate';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(100),
  email: z.email('must be a valid email'),
  password: passwordSchema,
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'is required'),
  password: passwordSchema,
});

export class AuthController {
  private authService = new AuthService();

  async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password } = parseBody(registerSchema, req.body);

      const token = await this.authService.register(name, email, password);
      res.status(201).json({ success: true, token });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw new AppError(400, 'Email and password are required');
      }

      const token = await this.authService.login(email, password);
      res.json({ success: true, token });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async googleLogin(req: Request, res: Response): Promise<void> {
    try {
      const { tokenId } = req.body;

      if (!tokenId) {
        throw new AppError(400, 'Google ID token is required');
      }

      const token = await this.authService.googleLogin(tokenId);
      res.json({ success: true, token });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  // The client discards its token. Use logoutAll to invalidate tokens server-side.
  async logout(_req: AuthRequest, res: Response): Promise<void> {
    res.json({ success: true, message: 'Logged out successfully' });
  }

  async logoutAll(req: AuthRequest, res: Response): Promise<void> {
    if (!req.userId) {
      throw new AppError(401, 'Authentication required');
    }

    await this.authService.logoutAll(req.userId);
    res.json({ success: true, message: 'Logged out on all devices' });
  }

  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        throw new AppError(400, 'Email is required');
      }

      await this.authService.forgotPassword(email);
      res.json({ success: true, message: 'If the email exists, a reset link has been sent' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, password } = parseBody(resetPasswordSchema, req.body);

      await this.authService.resetPassword(token, password);
      res.json({ success: true, message: 'Password reset successfully' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
