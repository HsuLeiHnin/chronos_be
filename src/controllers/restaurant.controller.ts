import { Response } from 'express';
import { z } from 'zod';
import { RestaurantService } from '../services/restaurant.service';
import { BookingService } from '../services/booking.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';
import { parseOptionalDate } from '../utils/date';
import { parseBody } from '../utils/validate';

function parseOptionalInt(value: unknown, field: string, min: number, max: number): number | undefined {
  if (value === undefined || value === '') return undefined;

  const parsed = typeof value === 'string' && /^\d+$/.test(value) ? parseInt(value, 10) : NaN;

  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    throw new AppError(400, `${field} must be a whole number between ${min} and ${max}`);
  }

  return parsed;
}

function parseOptionalNumber(value: unknown, field: string, min: number, max: number): number | undefined {
  if (value === undefined || value === '') return undefined;

  const parsed = typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value) ? Number(value) : NaN;

  if (Number.isNaN(parsed) || parsed < min || parsed > max) {
    throw new AppError(400, `${field} must be a number between ${min} and ${max}`);
  }

  return parsed;
}

// ?tag=Portuguese&tag=Riverside or ?tag=Portuguese,Riverside
function parseTags(value: unknown): string[] {
  const values = Array.isArray(value) ? value : value === undefined ? [] : [value];
  return values
    .filter((v): v is string => typeof v === 'string')
    .flatMap((v) => v.split(','))
    .map((v) => v.trim())
    .filter(Boolean);
}

const reviewSortSchema = z.enum(['newest', 'highest', 'lowest']);

const bookRestaurantSchema = z.object({
  timeSlotId: z.string().min(1, 'is required'),
  partySize: z.number().int().min(1).max(20),
  guestName: z.string().trim().min(1, 'is required').max(100),
  guestPhone: z
    .string()
    .trim()
    .regex(/^\+?[\d\s().-]{6,20}$/, 'must be a valid phone number')
    .optional(),
  specialRequest: z.string().trim().max(500).optional(),
  seating: z.string().trim().max(50).optional(),
  // Put the booking on the user's calendar (default) and optionally remind them.
  addToSchedule: z.boolean().default(true),
  reminderMinutes: z.number().int().min(0).max(10080).optional(),
});

export class RestaurantController {
  private restaurantService = new RestaurantService();
  private bookingService = new BookingService();

  async search(req: AuthRequest, res: Response): Promise<void> {
    try {
      const date = parseOptionalDate(req.query.date, 'date');
      const time = typeof req.query.time === 'string' ? req.query.time : undefined;
      const partySize = parseOptionalInt(req.query.partySize, 'partySize', 1, 20);
      const price = parseOptionalInt(req.query.price, 'price', 1, 4);
      const location = typeof req.query.location === 'string' ? req.query.location : undefined;
      const matchName = req.query.matchName === 'true';
      const tags = parseTags(req.query.tag);

      // Optional "near me" search: lat and lng go together; radiusKm only makes sense with them.
      const lat = parseOptionalNumber(req.query.lat, 'lat', -90, 90);
      const lng = parseOptionalNumber(req.query.lng, 'lng', -180, 180);
      const radiusKm = parseOptionalNumber(req.query.radiusKm, 'radiusKm', 0.1, 200);

      if ((lat === undefined) !== (lng === undefined)) {
        throw new AppError(400, 'lat and lng must be sent together');
      }

      if (radiusKm !== undefined && lat === undefined) {
        throw new AppError(400, 'radiusKm needs lat and lng');
      }

      const near = lat !== undefined && lng !== undefined ? { lat, lng, radiusKm: radiusKm ?? 30 } : undefined;

      const restaurants = await this.restaurantService.search({ date, time, partySize, price, location, matchName, tags, near });
      res.json({ success: true, restaurants });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const restaurant = await this.restaurantService.getById(String(req.params.id));
      res.json({ success: true, restaurant });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async getReviews(req: AuthRequest, res: Response): Promise<void> {
    try {
      const limit = parseOptionalInt(req.query.limit, 'limit', 1, 50) ?? 10;
      const offset = parseOptionalInt(req.query.offset, 'offset', 0, 100000) ?? 0;

      const sort = reviewSortSchema.default('newest').safeParse(req.query.sort);

      if (!sort.success) {
        throw new AppError(400, 'sort must be one of newest, highest, lowest');
      }

      const result = await this.restaurantService.getReviews(String(req.params.id), {
        limit,
        offset,
        sort: sort.data,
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

  async getSlots(req: AuthRequest, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const date = parseOptionalDate(req.query.date, 'date');
      const partySize = parseOptionalInt(req.query.partySize, 'partySize', 1, 20);

      const slots = await this.restaurantService.getSlots(id, date, false, partySize);
      res.json({ success: true, slots });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async book(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const input = parseBody(bookRestaurantSchema, req.body);

      const result = await this.bookingService.createRestaurantBooking(
        req.userId,
        String(req.params.id),
        input,
      );

      if (result.soldOut) {
        res.json({ success: false, message: 'Sold out', soldOut: true });
        return;
      }

      res.status(201).json({ success: true, booking: result.booking, event: result.event });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
