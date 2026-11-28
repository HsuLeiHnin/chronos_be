import { Response } from 'express';
import { BookingService } from '../services/booking.service';
import { AuthRequest } from '../middleware/auth.middleware';
import { AppError } from '../middleware/error.middleware';

export class BookingController {
  private bookingService = new BookingService();

  async list(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      const bookings = await this.bookingService.list(req.userId);
      res.json({ success: true, bookings });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }

  async cancel(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.userId) {
        throw new AppError(401, 'Authentication required');
      }

      await this.bookingService.cancel(String(req.params.id), req.userId);
      res.json({ success: true, message: 'Booking cancelled successfully' });
    } catch (error) {
      if (error instanceof AppError) {
        res.status(error.statusCode).json({ success: false, message: error.message });
        return;
      }
      throw error;
    }
  }
}
