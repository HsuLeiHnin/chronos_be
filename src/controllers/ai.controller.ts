import { Request, Response } from 'express';
import { AIService } from '../services/ai.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { z } from 'zod';
import { parseBody } from '../utils/validate';

const MAX_HISTORY = 6;

const chatSchema = z.object({
  message: z.string().trim().min(1, 'is required').max(500, 'must be at most 500 characters'),
  // IANA name from the device, e.g. "Asia/Bangkok".
  timezone: z.string().max(64).optional(),
  // Recent messages, oldest first. Only the last few are used.
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(1000),
      }),
    )
    .max(20)
    .optional(),
});

const confirmSchema = z.object({
  actionId: z.string().min(1, 'is required'),
  confirm: z.boolean(),
});

export class AIController {
  private aiService = new AIService();

  async chat(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const { message, timezone, history } = parseBody(chatSchema, req.body);

      const result = await this.aiService.chat(req.userId, message, {
        timezone,
        history: history?.slice(-MAX_HISTORY),
      });
      res.json({ success: true, ...result });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async confirm(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const { actionId, confirm } = parseBody(confirmSchema, req.body);

      const result = await this.aiService.confirm(req.userId, actionId, confirm);
      res.json({ success: true, ...result });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
