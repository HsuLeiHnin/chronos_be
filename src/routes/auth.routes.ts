import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import {
  forgotPasswordLimiters,
  googleLoginLimiter,
  loginLimiters,
  registerLimiter,
  resendVerificationLimiters,
  resetPasswordLimiter,
  verifyEmailLimiters,
} from '../middleware/rate-limit.middleware';

const router = Router();
const authController = new AuthController();

router.post('/register', registerLimiter, authController.register.bind(authController));
router.post('/verify-email', ...verifyEmailLimiters, authController.verifyEmail.bind(authController));
router.post('/resend-verification', ...resendVerificationLimiters, authController.resendVerification.bind(authController));
router.post('/login', ...loginLimiters, authController.login.bind(authController));
router.post('/google', googleLoginLimiter, authController.googleLogin.bind(authController));
router.post('/logout', authController.logout.bind(authController));
router.post('/logout-all', authenticate, authController.logoutAll.bind(authController));
router.post('/forgot-password', ...forgotPasswordLimiters, authController.forgotPassword.bind(authController));
router.post('/reset-password', resetPasswordLimiter, authController.resetPassword.bind(authController));

export { router as authRoutes };
