import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const bookingController = new BookingController();

// Listing and cancelling are generic across booking types.
// Creating a booking is per type, e.g. POST /restaurants/:id/bookings.
router.get('/', authenticate, bookingController.list.bind(bookingController));
router.delete('/:id', authenticate, bookingController.cancel.bind(bookingController));

export { router as bookingRoutes };
