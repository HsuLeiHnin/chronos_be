import { Router } from 'express';
import { RestaurantController } from '../controllers/restaurant.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const restaurantController = new RestaurantController();

router.get('/', authenticate, restaurantController.search.bind(restaurantController));
router.get('/:id', authenticate, restaurantController.getById.bind(restaurantController));
router.get('/:id/reviews', authenticate, restaurantController.getReviews.bind(restaurantController));
router.get('/:id/slots', authenticate, restaurantController.getSlots.bind(restaurantController));
router.post('/:id/bookings', authenticate, restaurantController.book.bind(restaurantController));

export { router as restaurantRoutes };
