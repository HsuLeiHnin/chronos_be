import { Router } from 'express';
import { AIController } from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth.middleware';
import { aiPerDayLimiter, aiPerMinuteLimiter } from '../middleware/rate-limit.middleware';

const router = Router();
const aiController = new AIController();

router.post('/chat', authenticate, aiPerMinuteLimiter, aiPerDayLimiter, aiController.chat.bind(aiController));
router.post('/confirm', authenticate, aiController.confirm.bind(aiController));

export { router as aiRoutes };
