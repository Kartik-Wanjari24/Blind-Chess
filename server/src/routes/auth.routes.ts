import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { authRateLimiter, strictRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public routes
router.post('/register', authRateLimiter, AuthController.register);
router.post('/login', authRateLimiter, AuthController.login);
router.post('/logout', AuthController.logout);
router.post('/verify-email', AuthController.verifyEmail);
router.post('/forgot-password', strictRateLimiter, AuthController.forgotPassword);
router.post('/reset-password', authRateLimiter, AuthController.resetPassword);
router.post('/refresh', AuthController.refreshToken);

// Protected routes
router.get('/me', authenticateToken, AuthController.getCurrentUser);

export default router;
