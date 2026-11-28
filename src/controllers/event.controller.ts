import { Request, Response } from 'express';
import { EventService } from '../services/event.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { z } from 'zod';
import { EventCategory } from '@prisma/client';
import { parseOptionalDate } from '../utils/date';
import { dateTimeSchema, parseBody } from '../utils/validate';

const categorySchema = z.enum(['FLIGHT', 'STAY', 'DINING', 'TRIP', 'OTHER']);

const createEventSchema = z.object({
  title: z.string().trim().min(1, 'is required').max(200),
  description: z.string().trim().max(1000).optional(),
  location: z.string().trim().max(200).optional(),
  category: categorySchema.optional(),
  startTime: dateTimeSchema,
  endTime: dateTimeSchema,
  reminderMinutes: z.number().int().min(0).max(10080).optional(),
});

export class EventController {
  private eventService = new EventService();

  async list(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const from = parseOptionalDate(req.query.from, 'from');
      const to = parseOptionalDate(req.query.to, 'to');

      const category = req.query.category === undefined ? undefined : categorySchema.safeParse(req.query.category);

      if (category && !category.success) {
        throw new AppError(400, 'category must be one of FLIGHT, STAY, DINING, TRIP, OTHER');
      }

      const events = await this.eventService.list(req.userId, from, to, category?.data as EventCategory | undefined);
      res.json({ success: true, events });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const input = parseBody(createEventSchema, req.body);

      const event = await this.eventService.create({ userId: req.userId, ...input });

      res.status(201).json({ success: true, event });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async remove(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const { id } = req.params;
      await this.eventService.remove(id.toString(), req.userId);
      res.json({ success: true, message: 'Event deleted successfully' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
