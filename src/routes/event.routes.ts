import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const eventController = new EventController();

router.get('/', authenticate, eventController.list.bind(eventController));
router.post('/', authenticate, eventController.create.bind(eventController));
router.delete('/:id', authenticate, eventController.remove.bind(eventController));

export { router as eventRoutes };
