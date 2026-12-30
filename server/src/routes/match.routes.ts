import { Router } from 'express';
import { MatchController } from '../controllers/match.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { generalRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// All match routes require authentication
router.use(authenticateToken);

// Static routes (must come BEFORE /:id dynamic routes)
router.post('/create', generalRateLimiter, MatchController.createMatch);
router.post('/bot', generalRateLimiter, MatchController.createBotMatch);
router.post('/join', generalRateLimiter, MatchController.joinMatch);
router.get('/active', MatchController.getActiveMatch);
router.get('/my-matches', MatchController.getMyMatches);
router.get('/stats', MatchController.getStats);

// Dynamic routes with :id parameter
router.get('/:id', MatchController.getMatch);
router.post('/:id/cancel', MatchController.cancelMatch);
router.post('/:id/leave', MatchController.leaveMatch);
router.post('/:id/terminate', MatchController.terminateMatch);

// Chess game endpoints
router.post('/:id/start', MatchController.startGame);
router.post('/:id/move', MatchController.makeMove);
router.get('/:id/state', MatchController.getGameState);
router.get('/:id/legal-moves/:square', MatchController.getLegalMoves);
router.post('/:id/resign', MatchController.resign);

export default router;
