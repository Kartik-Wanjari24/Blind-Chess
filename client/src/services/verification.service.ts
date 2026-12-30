/**
 * Verification API Service
 * Handles all camera verification API calls
 */

import { API_BASE_URL } from '../config/api';
import type { VerificationState, VerificationSession } from '../types/verification';

export interface VerificationStatusResponse {
  status: string;
  currentState: VerificationState | null;
  failureReason: string | null;
  verifiedAt: string | null;
  expiresAt: string;
  lastHeartbeatAt: string | null;
}

export class VerificationService {
  /**
   * Start verification process for a match
   */
  static async startVerification(
    matchId: string,
    token: string
  ): Promise<VerificationSession> {
    const response = await fetch(`${API_BASE_URL}/verification/${matchId}/start`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to start verification' }));
      throw new Error(error.error || 'Failed to start verification');
    }

    const data = await response.json();
    return {
      verificationId: data.data.verificationId,
      verificationToken: data.data.verificationToken,
      expiresAt: new Date(data.data.expiresAt),
    };
  }

  /**
   * Submit verification result
   */
  static async submitVerification(
    matchId: string,
    token: string,
    verificationToken: string,
    success: boolean,
    currentState: VerificationState,
    confidence: number,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/verification/${matchId}/submit`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        verificationToken,
        success,
        currentState,
        confidence,
        metadata,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to submit verification' }));
      throw new Error(error.error || 'Failed to submit verification');
    }
  }

  /**
   * Send heartbeat during active match
   */
  static async sendHeartbeat(
    matchId: string,
    token: string,
    currentState: VerificationState
  ): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/verification/${matchId}/heartbeat`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentState,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Heartbeat failed' }));
      throw new Error(error.error || 'Heartbeat failed');
    }
  }

  /**
   * Skip verification (casual mode)
   */
  static async skipVerification(matchId: string, token: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/verification/${matchId}/skip`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to skip verification' }));
      throw new Error(error.error || 'Failed to skip verification');
    }
  }

  /**
   * Get verification status
   */
  static async getVerificationStatus(
    matchId: string,
    token: string
  ): Promise<VerificationStatusResponse | null> {
    const response = await fetch(`${API_BASE_URL}/verification/${matchId}/status`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Failed to get status' }));
      throw new Error(error.error || 'Failed to get status');
    }

    const data = await response.json();
    return data.data;
  }
}
