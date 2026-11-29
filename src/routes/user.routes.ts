import { Router } from 'express';
import { UserController } from '../controllers/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { avatarUploadLimiter, profileUpdateLimiter } from '../middleware/rate-limit.middleware';
import { avatarUpload } from '../middleware/upload.middleware';

const router = Router();
const userController = new UserController();

router.get('/me', authenticate, userController.getProfile.bind(userController));
router.patch('/me', authenticate, profileUpdateLimiter, userController.updateProfile.bind(userController));
router.delete('/me', authenticate, userController.deleteAccount.bind(userController));

// Authenticate and rate-limit first, so nobody unauthenticated can make the server read an upload.
router.get('/me/avatar', authenticate, userController.getAvatar.bind(userController));
router.put('/me/avatar', authenticate, avatarUploadLimiter, avatarUpload, userController.uploadAvatar.bind(userController));
router.delete('/me/avatar', authenticate, userController.deleteAvatar.bind(userController));

export { router as userRoutes };
