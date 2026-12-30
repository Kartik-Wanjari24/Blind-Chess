import prisma from '../config/database.js';
import { nanoid } from 'nanoid';
import type { VerificationStatus, VerificationState, FailureReason } from '@prisma/client';

interface StartVerificationResult {
  verificationId: string;
  verificationToken: string;
  expiresAt: Date;
}

interface VerificationResult {
  success: boolean;
  status: VerificationStatus;
  currentState?: VerificationState;
  confidence?: number;
  metadata?: Record<string, unknown>;
}

export class VerificationService {
  private static readonly VERIFICATION_TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
  private static readonly HEARTBEAT_TIMEOUT_MS = 30 * 1000; // 30 seconds
  private static readonly MIN_VERIFICATION_CONFIDENCE = 0.75;

  /**
   * Start verification process for a player
   */
  static async startVerification(
    matchId: string,
    userId: string
  ): Promise<StartVerificationResult> {
    // Check if user is in the match
    const matchPlayer = await prisma.matchPlayer.findUnique({
      where: { matchId_userId: { matchId, userId } },
    });

    if (!matchPlayer) {
      throw new Error('You are not a player in this match');
    }

    // Check match status
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (match.status !== 'PLAYER_JOINED' && match.status !== 'VERIFICATION_PENDING') {
      throw new Error('Cannot start verification at this stage');
    }

    // Generate verification token
    const verificationToken = nanoid(32);
    const expiresAt = new Date(Date.now() + this.VERIFICATION_TIMEOUT_MS);

    // Create or update verification record
    const verification = await prisma.matchVerification.upsert({
      where: {
        matchId_userId: { matchId, userId },
      },
      create: {
        matchId,
        userId,
        status: 'IN_PROGRESS',
        verificationToken,
        expiresAt,
        metadata: {
          startedAt: new Date().toISOString(),
          userAgent: 'browser', // Will be populated from request
        },
      },
      update: {
        status: 'IN_PROGRESS',
        verificationToken,
        expiresAt,
        failureReason: null,
        verifiedAt: null,
        failedAt: null,
        metadata: {
          restartedAt: new Date().toISOString(),
        },
      },
    });

    // Update match status to VERIFICATION_PENDING if not already
    if (match.status === 'PLAYER_JOINED') {
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'VERIFICATION_PENDING' },
      });
    }

    return {
      verificationId: verification.id,
      verificationToken,
      expiresAt,
    };
  }

  /**
   * Submit verification result from client
   */
  static async submitVerification(
    matchId: string,
    userId: string,
    verificationToken: string,
    result: VerificationResult
  ): Promise<void> {
    // Validate verification record and token
    const verification = await prisma.matchVerification.findUnique({
      where: { matchId_userId: { matchId, userId } },
    });

    if (!verification) {
      throw new Error('Verification session not found');
    }

    if (verification.verificationToken !== verificationToken) {
      throw new Error('Invalid verification token');
    }

    if (verification.status === 'VERIFIED') {
      return; // Already verified, idempotent
    }

    // Check expiration
    if (new Date() > verification.expiresAt) {
      await this.handleVerificationFailure(
        matchId,
        userId,
        'VERIFICATION_EXPIRED',
        'EXPIRED'
      );
      throw new Error('Verification session expired');
    }

    // Validate confidence threshold
    if (result.confidence && result.confidence < this.MIN_VERIFICATION_CONFIDENCE) {
      throw new Error(
        `Verification confidence too low (${result.confidence.toFixed(2)} < ${this.MIN_VERIFICATION_CONFIDENCE})`
      );
    }

    // Update verification record
    if (result.success) {
      await prisma.matchVerification.update({
        where: { id: verification.id },
        data: {
          status: 'VERIFIED',
          currentState: result.currentState || 'EYES_COVERED',
          verifiedAt: new Date(),
          lastHeartbeatAt: new Date(),
          metadata: {
            ...(typeof verification.metadata === 'object' ? verification.metadata : {}),
            verifiedAt: new Date().toISOString(),
            confidence: result.confidence,
            finalState: result.currentState,
            ...result.metadata,
          },
        },
      });

      // Check if both players are verified
      await this.checkBothPlayersVerified(matchId);
    } else {
      await this.handleVerificationFailure(
        matchId,
        userId,
        'EYES_NOT_COVERED',
        'FAILED'
      );
      throw new Error('Verification failed: Eyes not covered');
    }
  }

  /**
   * Update heartbeat to confirm continuous monitoring
   */
  static async heartbeat(
    matchId: string,
    userId: string,
    currentState: VerificationState
  ): Promise<void> {
    const verification = await prisma.matchVerification.findUnique({
      where: { matchId_userId: { matchId, userId } },
    });

    if (!verification || verification.status !== 'VERIFIED') {
      return; // Not verified yet or verification ended
    }

    // Check for suspicious state changes
    if (currentState === 'EYES_VISIBLE' || currentState === 'EYES_CLOSED') {
      // Eyes became visible - potential violation
      await prisma.matchVerification.update({
        where: { id: verification.id },
        data: {
          currentState,
          metadata: {
            ...(typeof verification.metadata === 'object' ? verification.metadata : {}),
            lastWarning: new Date().toISOString(),
            warningState: currentState,
          },
        },
      });

      // Don't fail immediately - could be temporary adjustment
      // Backend will monitor pattern of heartbeats
    }

    await prisma.matchVerification.update({
      where: { id: verification.id },
      data: {
        lastHeartbeatAt: new Date(),
        currentState,
      },
    });
  }

  /**
   * Check if both players are verified and transition match to READY
   */
  static async checkBothPlayersVerified(matchId: string): Promise<boolean> {
    const verifications = await prisma.matchVerification.findMany({
      where: { matchId },
    });

    const players = await prisma.matchPlayer.findMany({
      where: { matchId },
    });

    if (players.length !== 2) {
      return false; // Not enough players
    }

    const allVerified = verifications.length === 2 &&
      verifications.every((v) => v.status === 'VERIFIED');

    if (allVerified) {
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'READY' },
      });
      return true;
    }

    return false;
  }

  /**
   * Handle verification failure
   */
  static async handleVerificationFailure(
    matchId: string,
    userId: string,
    reason: FailureReason,
    status: 'FAILED' | 'EXPIRED' = 'FAILED'
  ): Promise<void> {
    await prisma.matchVerification.upsert({
      where: { matchId_userId: { matchId, userId } },
      create: {
        matchId,
        userId,
        status,
        failureReason: reason,
        failedAt: new Date(),
        expiresAt: new Date(Date.now() + this.VERIFICATION_TIMEOUT_MS),
      },
      update: {
        status,
        failureReason: reason,
        failedAt: new Date(),
      },
    });
  }

  /**
   * Skip verification (for unverified casual matches)
   */
  static async skipVerification(matchId: string, userId: string): Promise<void> {
    await prisma.matchVerification.upsert({
      where: { matchId_userId: { matchId, userId } },
      create: {
        matchId,
        userId,
        status: 'SKIPPED',
        failureReason: 'MANUAL_SKIP',
        expiresAt: new Date(Date.now() + this.VERIFICATION_TIMEOUT_MS),
        metadata: {
          skippedAt: new Date().toISOString(),
        },
      },
      update: {
        status: 'SKIPPED',
        failureReason: 'MANUAL_SKIP',
        metadata: {
          skippedAt: new Date().toISOString(),
        },
      },
    });

    // Check if both players skipped
    const verifications = await prisma.matchVerification.findMany({
      where: { matchId },
    });

    const players = await prisma.matchPlayer.findMany({
      where: { matchId },
    });

    if (
      players.length === 2 &&
      verifications.length === 2 &&
      verifications.every((v) => v.status === 'SKIPPED')
    ) {
      // Both skipped - allow unverified game
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'READY' },
      });
    }
  }

  /**
   * Get verification status for a match
   */
  static async getVerificationStatus(matchId: string, userId: string) {
    const verification = await prisma.matchVerification.findUnique({
      where: { matchId_userId: { matchId, userId } },
    });

    if (!verification) {
      return null;
    }

    return {
      status: verification.status,
      currentState: verification.currentState,
      failureReason: verification.failureReason,
      verifiedAt: verification.verifiedAt,
      expiresAt: verification.expiresAt,
      lastHeartbeatAt: verification.lastHeartbeatAt,
    };
  }

  /**
   * Expire stale verifications (cron job or periodic cleanup)
   */
  static async expireStaleVerifications(): Promise<number> {
    const result = await prisma.matchVerification.updateMany({
      where: {
        status: 'IN_PROGRESS',
        expiresAt: { lt: new Date() },
      },
      data: {
        status: 'EXPIRED',
        failureReason: 'TIMEOUT',
        failedAt: new Date(),
      },
    });

    return result.count;
  }

  /**
   * Detect missing heartbeats (called periodically)
   */
  static async detectMissingHeartbeats(): Promise<void> {
    const staleCutoff = new Date(Date.now() - this.HEARTBEAT_TIMEOUT_MS);

    const staleVerifications = await prisma.matchVerification.findMany({
      where: {
        status: 'VERIFIED',
        lastHeartbeatAt: { lt: staleCutoff },
      },
      include: {
        match: true,
      },
    });

    // For now, just log - in production, could pause match or send warnings
    if (staleVerifications.length > 0) {
      console.warn(
        `[Verification] ${staleVerifications.length} verifications with missing heartbeats`
      );
    }
  }
}
