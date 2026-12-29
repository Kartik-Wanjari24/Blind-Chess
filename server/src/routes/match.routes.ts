import { Router } from 'express';
import { MatchController } from '../controllers/match.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { generalRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// All match routes require authentication
router.use(authenticateToken);

// Create match
router.post('/create', generalRateLimiter, MatchController.createMatch);

// Join match
router.post('/join', generalRateLimiter, MatchController.joinMatch);

// Get match details
router.get('/:id', MatchController.getMatch);

// Get user's matches
router.get('/my-matches', MatchController.getMyMatches);

// Get user's statistics
router.get('/stats', MatchController.getStats);

// Cancel match
router.post('/:id/cancel', MatchController.cancelMatch);

// Leave match
router.post('/:id/leave', MatchController.leaveMatch);

export default router;
