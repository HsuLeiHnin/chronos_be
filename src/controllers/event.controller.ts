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

// Text that may be cleared: an empty string or null removes it.
const clearableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null)
    .nullable()
    .optional();

// Every field is optional; only the ones sent are changed.
const updateEventSchema = z
  .object({
    title: z.string().trim().min(1, 'cannot be empty').max(200).optional(),
    description: clearableText(1000),
    location: clearableText(200),
    category: categorySchema.optional(),
    startTime: dateTimeSchema.optional(),
    endTime: dateTimeSchema.optional(),
    reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), 'Send at least one field to change');

export class EventController {
  private eventService = new EventService();

  async get(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const event = await this.eventService.getById(req.params.id.toString(), req.userId);
      res.json({ success: true, event });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const input = parseBody(updateEventSchema, req.body);

      const event = await this.eventService.update(req.params.id.toString(), req.userId, input);
      res.json({ success: true, event });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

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
      const flag = req.query.cancelBooking;

      if (flag !== undefined && flag !== 'true' && flag !== 'false') {
        throw new AppError(400, 'cancelBooking must be true or false');
      }

      const { cancelledBookingId } = await this.eventService.remove(id.toString(), req.userId, {
        cancelBooking: flag === 'true',
      });

      res.json({
        success: true,
        message: cancelledBookingId ? 'Event deleted and booking cancelled' : 'Event deleted successfully',
        ...(cancelledBookingId && { cancelledBookingId }),
      });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
