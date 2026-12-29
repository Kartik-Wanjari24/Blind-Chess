import { Response } from 'express';
import { z } from 'zod';
import { MatchService } from '../services/match.service.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

const joinMatchSchema = z.object({
  roomCode: z.string().min(1, 'Room code is required'),
});

export class MatchController {
  /**
   * POST /api/matches/create
   * Create a new match
   */
  static async createMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const result = await MatchService.createMatch(req.user.userId);

      res.status(201).json({
        success: true,
        data: {
          matchId: result.match.id,
          roomCode: result.roomCode,
          formattedRoomCode: result.formattedRoomCode,
          status: result.match.status,
          expiresAt: result.match.expiresAt,
        },
        message: 'Match created successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create match',
      });
    }
  }

  /**
   * POST /api/matches/join
   * Join an existing match
   */
  static async joinMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { roomCode } = joinMatchSchema.parse(req.body);

      const result = await MatchService.joinMatch(req.user.userId, roomCode);

      res.json({
        success: true,
        data: {
          matchId: result.match.id,
          status: result.match.status,
          color: result.player.color,
        },
        message: 'Successfully joined match',
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: 'Validation error',
          details: error.errors,
        });
        return;
      }

      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join match',
      });
    }
  }

  /**
   * GET /api/matches/:id
   * Get match details
   */
  static async getMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const match = await MatchService.getMatch(id, req.user.userId);

      res.json({
        success: true,
        data: { match },
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        error: error instanceof Error ? error.message : 'Match not found',
      });
    }
  }

  /**
   * GET /api/matches/my-matches
   * Get user's match history
   */
  static async getMyMatches(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const matches = await MatchService.getUserMatches(req.user.userId);

      res.json({
        success: true,
        data: { matches },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch matches',
      });
    }
  }

  /**
   * GET /api/matches/stats
   * Get user's match statistics
   */
  static async getStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const stats = await MatchService.getUserStats(req.user.userId);

      res.json({
        success: true,
        data: { stats },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch statistics',
      });
    }
  }

  /**
   * POST /api/matches/:id/cancel
   * Cancel a match (creator only)
   */
  static async cancelMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      await MatchService.cancelMatch(id, req.user.userId);

      res.json({
        success: true,
        message: 'Match cancelled successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cancel match',
      });
    }
  }

  /**
   * POST /api/matches/:id/leave
   * Leave a match
   */
  static async leaveMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      await MatchService.leaveMatch(id, req.user.userId);

      res.json({
        success: true,
        message: 'Left match successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to leave match',
      });
    }
  }
}
