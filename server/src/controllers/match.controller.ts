import { Response } from 'express';
import { z } from 'zod';
import { MatchService } from '../services/match.service.js';
import { SocketService } from '../services/socket.service.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

const joinMatchSchema = z.object({
  roomCode: z.string().min(1, 'Room code is required'),
});

const makeMoveSchema = z.object({
  from: z.string().length(2, 'From square must be 2 characters (e.g., e2)'),
  to: z.string().length(2, 'To square must be 2 characters (e.g., e4)'),
  promotion: z.enum(['q', 'r', 'b', 'n']).optional(),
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

      const { timeControlMinutes, timeControlIncrement } = req.body || {};
      const result = await MatchService.createMatch(
        req.user.userId,
        timeControlMinutes !== undefined ? timeControlMinutes : null,
        timeControlIncrement !== undefined ? timeControlIncrement : 0
      );

      res.status(201).json({
        success: true,
        data: {
          matchId: result.match.id,
          roomCode: result.roomCode,
          formattedRoomCode: result.formattedRoomCode,
          status: result.match.status,
          expiresAt: result.match.expiresAt,
          timeControlMinutes: result.match.timeControlMinutes,
          timeControlIncrement: result.match.timeControlIncrement,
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
   * GET /api/matches/active
   * Get user's currently active match
   */
  static async getActiveMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const match = await MatchService.getActiveMatch(req.user.userId);

      res.json({
        success: true,
        data: { match },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch active match',
      });
    }
  }

  /**
   * POST /api/matches/:id/terminate
   * Terminate a match explicitly for both participants
   */
  static async terminateMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      await MatchService.terminateMatch(id, req.user.userId);

      res.json({
        success: true,
        message: 'Match terminated successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to terminate match',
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

  /**
   * POST /api/matches/:id/move
   * Make a chess move
   */
  static async makeMove(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;
      const moveData = makeMoveSchema.parse(req.body);

      const result = await MatchService.makeMove(id, req.user.userId, moveData);
      SocketService.broadcastMove(id, result);

      res.json({
        success: true,
        data: result,
        message: 'Move made successfully',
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
        error: error instanceof Error ? error.message : 'Failed to make move',
      });
    }
  }

  /**
   * GET /api/matches/:id/state
   * Get current game state
   */
  static async getGameState(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const state = await MatchService.getGameState(id, req.user.userId);

      res.json({
        success: true,
        data: state,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get game state',
      });
    }
  }

  /**
   * GET /api/matches/:id/legal-moves/:square
   * Get legal moves for a piece at a square
   */
  static async getLegalMoves(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id, square } = req.params;

      const moves = await MatchService.getLegalMoves(id, req.user.userId, square);

      res.json({
        success: true,
        data: moves,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get legal moves',
      });
    }
  }

  /**
   * POST /api/matches/:id/resign
   * Resign from a game
   */
  static async resign(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const result = await MatchService.resignGame(id, req.user.userId);
      SocketService.broadcastGameOver(id, result);

      res.json({
        success: true,
        data: result,
        message: 'Resigned successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to resign',
      });
    }
  }

  /**
   * POST /api/matches/bot
   * Create a practice match against AI bot
   */
  static async createBotMatch(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { difficulty, playerColor, timeControlMinutes, timeControlIncrement } = req.body || {};
      const match = await MatchService.createBotMatch(
        req.user.userId,
        difficulty || 'Medium',
        playerColor || 'WHITE',
        timeControlMinutes !== undefined ? timeControlMinutes : 10,
        timeControlIncrement !== undefined ? timeControlIncrement : 0
      );

      res.status(201).json({
        success: true,
        data: {
          matchId: match.id,
        },
        message: 'Bot match created successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create bot match',
      });
    }
  }
  static async startGame(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const result = await MatchService.startGame(id, req.user.userId);

      res.json({
        success: true,
        data: result,
        message: 'Game started successfully',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start game',
      });
    }
  }
}
