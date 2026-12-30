import { Response } from 'express';
import { z } from 'zod';
import { VerificationService } from '../services/verification.service.js';
import type { AuthRequest } from '../middleware/auth.middleware.js';

const submitVerificationSchema = z.object({
  verificationToken: z.string().min(1),
  success: z.boolean(),
  currentState: z.enum([
    'FACE_NOT_DETECTED',
    'EYES_VISIBLE',
    'EYES_CLOSED',
    'EYES_COVERED',
    'UNKNOWN',
    'CAMERA_ERROR',
  ]).optional(),
  confidence: z.number().min(0).max(1).optional(),
  metadata: z.record(z.any()).optional(),
});

const heartbeatSchema = z.object({
  currentState: z.enum([
    'FACE_NOT_DETECTED',
    'EYES_VISIBLE',
    'EYES_CLOSED',
    'EYES_COVERED',
    'UNKNOWN',
    'CAMERA_ERROR',
  ]),
});

export class VerificationController {
  /**
   * POST /api/verification/:matchId/start
   * Start verification process
   */
  static async startVerification(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { matchId } = req.params;

      const result = await VerificationService.startVerification(matchId, req.user.userId);

      res.json({
        success: true,
        data: result,
        message: 'Verification started',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start verification',
      });
    }
  }

  /**
   * POST /api/verification/:matchId/submit
   * Submit verification result
   */
  static async submitVerification(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { matchId } = req.params;
      const data = submitVerificationSchema.parse(req.body);

      await VerificationService.submitVerification(
        matchId,
        req.user.userId,
        data.verificationToken,
        {
          success: data.success,
          status: 'VERIFIED', // This will be set by service based on success
          currentState: data.currentState,
          confidence: data.confidence,
          metadata: data.metadata,
        }
      );

      res.json({
        success: true,
        message: 'Verification submitted successfully',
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
        error: error instanceof Error ? error.message : 'Failed to submit verification',
      });
    }
  }

  /**
   * POST /api/verification/:matchId/heartbeat
   * Send heartbeat during active match
   */
  static async heartbeat(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { matchId } = req.params;
      const { currentState } = heartbeatSchema.parse(req.body);

      await VerificationService.heartbeat(matchId, req.user.userId, currentState);

      res.json({
        success: true,
        message: 'Heartbeat received',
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
        error: error instanceof Error ? error.message : 'Failed to send heartbeat',
      });
    }
  }

  /**
   * POST /api/verification/:matchId/skip
   * Skip verification (casual unverified match)
   */
  static async skipVerification(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { matchId } = req.params;

      await VerificationService.skipVerification(matchId, req.user.userId);

      res.json({
        success: true,
        message: 'Verification skipped - casual mode enabled',
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to skip verification',
      });
    }
  }

  /**
   * GET /api/verification/:matchId/status
   * Get verification status
   */
  static async getStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user?.userId) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
        });
        return;
      }

      const { matchId } = req.params;

      const status = await VerificationService.getVerificationStatus(matchId, req.user.userId);

      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get status',
      });
    }
  }
}
