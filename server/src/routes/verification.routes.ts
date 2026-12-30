import { Router } from 'express';
import { VerificationController } from '../controllers/verification.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { generalRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// All verification routes require authentication
router.use(authenticateToken);

// Start verification process
router.post('/:matchId/start', generalRateLimiter, VerificationController.startVerification);

// Submit verification result
router.post('/:matchId/submit', generalRateLimiter, VerificationController.submitVerification);

// Send heartbeat
router.post('/:matchId/heartbeat', VerificationController.heartbeat);

// Skip verification (casual mode)
router.post('/:matchId/skip', generalRateLimiter, VerificationController.skipVerification);

// Get verification status
router.get('/:matchId/status', VerificationController.getStatus);

export default router;
