import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();
const userController = new UserController();

router.get('/me', authenticate, userController.getProfile.bind(userController));
router.delete('/me', authenticate, userController.deleteAccount.bind(userController));

export { router as userRoutes };
