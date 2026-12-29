import prisma from '../config/database.js';
import { RoomCodeService } from './roomCode.service.js';
import type { Match, MatchPlayer } from '@prisma/client';

export interface CreateMatchResult {
  match: Match;
  roomCode: string;
  formattedRoomCode: string;
}

export interface JoinMatchResult {
  match: Match & { players: MatchPlayer[] };
  player: MatchPlayer;
}

export interface MatchWithPlayers extends Match {
  players: (MatchPlayer & { user: { id: string; username: string; email: string } })[];
  creator: { id: string; username: string; email: string };
}

export class MatchService {
  /**
   * Create a new match
   */
  static async createMatch(userId: string): Promise<CreateMatchResult> {
    // Check if user already has an active match
    const existingMatch = await prisma.match.findFirst({
      where: {
        OR: [
          { creatorId: userId },
          { players: { some: { userId } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
        },
      },
    });

    if (existingMatch) {
      throw new Error('You already have an active match. Please complete or cancel it first.');
    }

    // Generate unique room code
    let roomCode: string;
    let attempts = 0;
    const maxAttempts = 10;

    do {
      roomCode = RoomCodeService.generateRoomCode();
      const existing = await prisma.match.findUnique({
        where: { roomCode },
      });
      if (!existing) break;
      attempts++;
    } while (attempts < maxAttempts);

    if (attempts >= maxAttempts) {
      throw new Error('Failed to generate unique room code. Please try again.');
    }

    // Create match with creator as first player (WHITE)
    const match = await prisma.match.create({
      data: {
        roomCode,
        creatorId: userId,
        status: 'WAITING',
        expiresAt: RoomCodeService.getMatchExpiry(),
        players: {
          create: {
            userId,
            color: 'WHITE',
            isCreator: true,
          },
        },
      },
    });

    return {
      match,
      roomCode,
      formattedRoomCode: RoomCodeService.formatRoomCode(roomCode),
    };
  }

  /**
   * Join an existing match
   */
  static async joinMatch(userId: string, roomCode: string): Promise<JoinMatchResult> {
    // Normalize and validate room code
    const normalizedCode = RoomCodeService.normalizeRoomCode(roomCode);

    if (!RoomCodeService.isValidFormat(normalizedCode)) {
      throw new Error('Invalid room code format');
    }

    // Use transaction for safe concurrent joins
    return await prisma.$transaction(async (tx) => {
      // Find match
      const match = await tx.match.findUnique({
        where: { roomCode: normalizedCode },
        include: { players: true },
      });

      if (!match) {
        throw new Error('Match not found. Please check the room code.');
      }

      // Check if match is expired
      if (match.expiresAt < new Date()) {
        await tx.match.update({
          where: { id: match.id },
          data: { status: 'EXPIRED' },
        });
        throw new Error('This match has expired.');
      }

      // Check match status
      if (match.status !== 'WAITING') {
        throw new Error('This match is no longer accepting players.');
      }

      // Check if user is already in this match
      const existingPlayer = match.players.find((p) => p.userId === userId);
      if (existingPlayer) {
        throw new Error('You have already joined this match.');
      }

      // Check if match is full
      if (match.players.length >= 2) {
        throw new Error('This match is full.');
      }

      // Check if user has another active match
      const userActiveMatch = await tx.match.findFirst({
        where: {
          OR: [
            { creatorId: userId },
            { players: { some: { userId } } },
          ],
          status: {
            in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
          },
          id: { not: match.id },
        },
      });

      if (userActiveMatch) {
        throw new Error('You already have another active match.');
      }

      // Add player as BLACK
      const player = await tx.matchPlayer.create({
        data: {
          matchId: match.id,
          userId,
          color: 'BLACK',
          isCreator: false,
        },
      });

      // Update match status
      const updatedMatch = await tx.match.update({
        where: { id: match.id },
        data: { status: 'PLAYER_JOINED' },
        include: { players: true },
      });

      return { match: updatedMatch, player };
    });
  }

  /**
   * Get match by ID with full details
   */
  static async getMatch(matchId: string, userId: string): Promise<MatchWithPlayers> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                email: true,
              },
            },
          },
        },
        creator: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if user is authorized to view this match
    const isPlayer = match.players.some((p) => p.userId === userId);
    if (!isPlayer) {
      throw new Error('You are not authorized to view this match');
    }

    return match;
  }

  /**
   * Get user's match history
   */
  static async getUserMatches(userId: string) {
    const matches = await prisma.match.findMany({
      where: {
        players: {
          some: { userId },
        },
      },
      include: {
        players: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return matches;
  }

  /**
   * Get user's match statistics
   */
  static async getUserStats(userId: string) {
    const matches = await prisma.match.findMany({
      where: {
        players: {
          some: { userId },
        },
        status: 'COMPLETED',
      },
      include: {
        players: true,
      },
    });

    // For now, return basic stats (wins/losses will be tracked in Phase 7 with actual gameplay)
    const totalGames = matches.length;

    return {
      totalGames,
      wins: 0, // Will be calculated from match results in Phase 7
      losses: 0,
      draws: 0,
    };
  }

  /**
   * Cancel a match (creator only)
   */
  static async cancelMatch(matchId: string, userId: string): Promise<void> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (match.creatorId !== userId) {
      throw new Error('Only the match creator can cancel the match');
    }

    if (match.status === 'IN_PROGRESS' || match.status === 'COMPLETED') {
      throw new Error('Cannot cancel a match that is in progress or completed');
    }

    await prisma.match.update({
      where: { id: matchId },
      data: { status: 'CANCELLED' },
    });
  }

  /**
   * Leave a match (before it starts)
   */
  static async leaveMatch(matchId: string, userId: string): Promise<void> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    const player = match.players.find((p) => p.userId === userId);
    if (!player) {
      throw new Error('You are not in this match');
    }

    if (match.status !== 'WAITING' && match.status !== 'PLAYER_JOINED') {
      throw new Error('Cannot leave a match that has already started');
    }

    // If creator leaves, cancel the match
    if (player.isCreator) {
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'CANCELLED' },
      });
    } else {
      // Remove player and update status back to WAITING
      await prisma.matchPlayer.delete({
        where: { id: player.id },
      });

      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'WAITING' },
      });
    }
  }
}
