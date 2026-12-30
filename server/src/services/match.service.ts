import prisma from '../config/database.js';
import { RoomCodeService } from './roomCode.service.js';
import { ChessService, type ChessMove } from './chess.service.js';
import { ChessAiService } from './chessAi.service.js';
import { SocketService } from './socket.service.js';
import type { Match, MatchPlayer, PlayerColor } from '@prisma/client';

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
  static async createMatch(
    userId: string,
    timeControlMinutes: number | null = null,
    timeControlIncrement: number = 0
  ): Promise<CreateMatchResult> {
    // First, expire any old matches that have passed their expiry time
    await prisma.match.updateMany({
      where: {
        OR: [
          { creatorId: userId },
          { players: { some: { userId } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY'],
        },
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        status: 'EXPIRED',
      },
    });

    // Also expire any unstarted solo WAITING matches created by this user
    await prisma.match.updateMany({
      where: {
        creatorId: userId,
        status: 'WAITING',
      },
      data: {
        status: 'EXPIRED',
      },
    });

    // Check if user already has an active match (excluding expired ones)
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
        timeControlMinutes,
        timeControlIncrement,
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

  static async getOrCreateBotUser() {
    let botUser = await prisma.user.findUnique({
      where: { email: 'bot@blindchess.ai' },
    });
    if (!botUser) {
      botUser = await prisma.user.create({
        data: {
          username: 'ChessBot',
          email: 'bot@blindchess.ai',
          passwordHash: 'bot_secure_hash_placeholder',
          emailVerified: true,
        },
      });
    }
    return botUser;
  }

  static async createBotMatch(
    userId: string,
    difficulty: string = 'Medium',
    playerColorOption: 'WHITE' | 'BLACK' | 'RANDOM' = 'WHITE',
    timeControlMinutes: number | null = 10,
    timeControlIncrement: number = 0
  ) {
    const botUser = await this.getOrCreateBotUser();

    let playerColor: 'WHITE' | 'BLACK' = 'WHITE';
    if (playerColorOption === 'BLACK') {
      playerColor = 'BLACK';
    } else if (playerColorOption === 'RANDOM') {
      playerColor = Math.random() < 0.5 ? 'WHITE' : 'BLACK';
    }

    const botColor = playerColor === 'WHITE' ? 'BLACK' : 'WHITE';
    const roomCode = RoomCodeService.generateRoomCode();
    const initialTimeMs = timeControlMinutes ? timeControlMinutes * 60 * 1000 : null;
    const { fen, pgn } = ChessService.initializeGame();

    const match = await prisma.match.create({
      data: {
        roomCode,
        creatorId: userId,
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        expiresAt: RoomCodeService.getMatchExpiry(),
        timeControlMinutes,
        timeControlIncrement,
        whiteTimeRemaining: initialTimeMs,
        blackTimeRemaining: initialTimeMs,
        lastClockUpdate: initialTimeMs ? new Date() : null,
        isBotMatch: true,
        botDifficulty: difficulty,
        fen,
        pgn,
        currentTurn: 'WHITE',
        moveHistory: [],
        players: {
          create: [
            { userId, color: playerColor, isCreator: true },
            { userId: botUser.id, color: botColor, isCreator: false },
          ],
        },
      },
      include: {
        players: {
          include: {
            user: { select: { id: true, username: true } },
          },
        },
      },
    });

    let currentMatch = match;
    if (botColor === 'WHITE') {
      const botMove = ChessAiService.findBestMove(fen, difficulty);
      if (botMove) {
        const moveRes = ChessService.makeMove(fen, {
          from: botMove.from,
          to: botMove.to,
          promotion: botMove.promotion as any,
        });
        if (moveRes.success) {
          const moveHistory: any[] = [{
            from: botMove.from,
            to: botMove.to,
            promotion: botMove.promotion,
            san: moveRes.move?.san,
            timestamp: new Date().toISOString(),
            playerColor: 'WHITE',
          }];
          currentMatch = await prisma.match.update({
            where: { id: match.id },
            data: {
              fen: moveRes.fen,
              pgn: moveRes.pgn,
              currentTurn: 'BLACK',
              moveHistory,
            },
            include: {
              players: { include: { user: { select: { id: true, username: true } } } },
            },
          });
        }
      }
    }

    return currentMatch;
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
      // First, expire any old matches that have passed their expiry time
      await tx.match.updateMany({
        where: {
          OR: [
            { creatorId: userId },
            { players: { some: { userId } } },
          ],
          status: {
            in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY'],
          },
          expiresAt: {
            lt: new Date(),
          },
        },
        data: {
          status: 'EXPIRED',
        },
      });

      // Also expire any unstarted solo WAITING matches created by this user
      await tx.match.updateMany({
        where: {
          creatorId: userId,
          status: 'WAITING',
        },
        data: {
          status: 'EXPIRED',
        },
      });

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
   * Get user's currently active match (if any)
   */
  static async getActiveMatch(userId: string) {
    const match = await prisma.match.findFirst({
      where: {
        OR: [
          { creatorId: userId },
          { players: { some: { userId } } },
        ],
        status: {
          in: ['WAITING', 'PLAYER_JOINED', 'VERIFICATION_PENDING', 'READY', 'IN_PROGRESS'],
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
        creator: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    return match;
  }

  /**
   * Terminate a match explicitly for both participants
   */
  static async terminateMatch(matchId: string, userId: string): Promise<void> {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    const isPlayer = match.players.some((p) => p.userId === userId);
    if (!isPlayer) {
      throw new Error('You are not a participant in this match');
    }

    if (match.status === 'TERMINATED' || match.status === 'COMPLETED') {
      return; // Idempotent
    }

    await prisma.match.update({
      where: { id: matchId },
      data: {
        status: 'TERMINATED',
        completedAt: new Date(),
      },
    });

    SocketService.broadcastGameOver(matchId, {
      matchId,
      status: 'TERMINATED',
      terminatedBy: userId,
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

    // Check if match has expired
    if (match.expiresAt < new Date() && match.status !== 'EXPIRED' && match.status !== 'COMPLETED' && match.status !== 'CANCELLED') {
      await prisma.match.update({
        where: { id: matchId },
        data: { status: 'EXPIRED' },
      });
      // Allow leaving expired match by treating it as cancelled
      return;
    }

    if (match.status !== 'WAITING' && match.status !== 'PLAYER_JOINED' && match.status !== 'VERIFICATION_PENDING' && match.status !== 'READY') {
      throw new Error('Cannot leave a match that has already started or is finished');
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

  /**
   * Start the chess game
   */
  static async startGame(matchId: string, userId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if user is in this match
    const isPlayer = match.players.some((p) => p.userId === userId);
    if (!isPlayer) {
      throw new Error('You are not in this match');
    }

    // Check if match has exactly 2 players
    if (match.players.length !== 2) {
      throw new Error('Cannot start game without 2 players');
    }

    // Check if match is in correct status - MUST be READY (both players verified or both skipped)
    if (match.status !== 'READY') {
      throw new Error('Match cannot be started. Both players must complete verification first (or both skip for casual mode).');
    }

    // Double-check verification status to ensure both players are verified or both skipped
    const verifications = await prisma.matchVerification.findMany({
      where: { matchId },
    });

    if (verifications.length === 2) {
      const allVerified = verifications.every((v) => v.status === 'VERIFIED');
      const allSkipped = verifications.every((v) => v.status === 'SKIPPED');

      if (!allVerified && !allSkipped) {
        throw new Error('Cannot start game. Both players must be verified, or both must skip verification.');
      }
    } else if (verifications.length !== 0) {
      // Partial verification state - shouldn't happen but guard against it
      throw new Error('Invalid verification state. Please restart verification process.');
    }

    // Initialize chess game
    const { fen, pgn } = ChessService.initializeGame();
    const initialTimeMs = match.timeControlMinutes ? match.timeControlMinutes * 60 * 1000 : null;

    // Update match with initial chess state
    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: {
        status: 'IN_PROGRESS',
        startedAt: new Date(),
        fen,
        pgn,
        currentTurn: 'WHITE',
        moveHistory: [],
        whiteTimeRemaining: initialTimeMs,
        blackTimeRemaining: initialTimeMs,
        lastClockUpdate: initialTimeMs ? new Date() : null,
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
    });

    return {
      match: updatedMatch,
      fen,
      currentTurn: 'WHITE',
    };
  }

  /**
   * Make a chess move
   */
  static async makeMove(matchId: string, userId: string, move: ChessMove) {
    return await prisma.$transaction(async (tx) => {
      // Get match with players
      const match = await tx.match.findUnique({
        where: { id: matchId },
        include: { players: true },
      });

      if (!match) {
        throw new Error('Match not found');
      }

      // Check if match is in progress
      if (match.status !== 'IN_PROGRESS') {
        throw new Error('Match is not in progress');
      }

      // Check if game has FEN (should always have one if IN_PROGRESS)
      if (!match.fen) {
        throw new Error('Game state not found');
      }

      // Find player making the move
      const player = match.players.find((p) => p.userId === userId);
      if (!player) {
        throw new Error('You are not in this match');
      }

      // Check if it's player's turn
      if (match.currentTurn !== player.color) {
        throw new Error(`It's not your turn. Current turn: ${match.currentTurn}`);
      }

      // Validate and make the move
      const moveResult = ChessService.makeMove(match.fen, move);

      if (!moveResult.success) {
        throw new Error('Invalid move');
      }

      // Prepare move history entry
      const moveHistory = (match.moveHistory as Array<{
        from: string;
        to: string;
        promotion?: string;
        san?: string;
        timestamp: string;
        playerColor: string;
      }>) || [];
      moveHistory.push({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
        san: moveResult.move?.san,
        timestamp: new Date().toISOString(),
        playerColor: player.color,
      });

      // Determine next turn
      const nextTurn: PlayerColor = player.color === 'WHITE' ? 'BLACK' : 'WHITE';

      // Clock calculations if time control is active
      let whiteTimeRemaining = match.whiteTimeRemaining;
      let blackTimeRemaining = match.blackTimeRemaining;
      let gameResult: 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW' | 'STALEMATE' | null = null;
      let gameEndReason: 'CHECKMATE' | 'RESIGNATION' | 'TIMEOUT' | 'DRAW_AGREEMENT' | 'STALEMATE' | 'INSUFFICIENT_MATERIAL' | 'THREEFOLD_REPETITION' | 'FIFTY_MOVE_RULE' | null = null;
      let newStatus: 'IN_PROGRESS' | 'COMPLETED' = 'IN_PROGRESS';
      let completedAt: Date | null = null;
      const now = new Date();

      if (match.timeControlMinutes && match.lastClockUpdate && whiteTimeRemaining !== null && blackTimeRemaining !== null) {
        const elapsed = now.getTime() - new Date(match.lastClockUpdate).getTime();

        if (player.color === 'WHITE') {
          whiteTimeRemaining = Math.max(0, whiteTimeRemaining - elapsed);
          if (whiteTimeRemaining === 0) {
            gameResult = 'BLACK_WIN';
            gameEndReason = 'TIMEOUT';
            newStatus = 'COMPLETED';
            completedAt = now;
          } else {
            whiteTimeRemaining += (match.timeControlIncrement || 0) * 1000;
          }
        } else {
          blackTimeRemaining = Math.max(0, blackTimeRemaining - elapsed);
          if (blackTimeRemaining === 0) {
            gameResult = 'WHITE_WIN';
            gameEndReason = 'TIMEOUT';
            newStatus = 'COMPLETED';
            completedAt = now;
          } else {
            blackTimeRemaining += (match.timeControlIncrement || 0) * 1000;
          }
        }
      }

      if (newStatus !== 'COMPLETED') {
        if (moveResult.isCheckmate) {
          gameResult = player.color === 'WHITE' ? 'WHITE_WIN' : 'BLACK_WIN';
          gameEndReason = 'CHECKMATE';
          newStatus = 'COMPLETED';
          completedAt = now;
        } else if (moveResult.isStalemate) {
          gameResult = 'STALEMATE';
          gameEndReason = 'STALEMATE';
          newStatus = 'COMPLETED';
          completedAt = now;
        } else if (moveResult.isDraw) {
          gameResult = 'DRAW';
          const status = ChessService.getGameStatus(moveResult.fen);
          if (status.isInsufficientMaterial) {
            gameEndReason = 'INSUFFICIENT_MATERIAL';
          } else if (status.isThreefoldRepetition) {
            gameEndReason = 'THREEFOLD_REPETITION';
          } else {
            gameEndReason = 'FIFTY_MOVE_RULE';
          }
          newStatus = 'COMPLETED';
          completedAt = now;
        }
      }

      // Update match with new state
      const updatedMatch = await tx.match.update({
        where: { id: matchId },
        data: {
          fen: moveResult.fen,
          pgn: moveResult.pgn,
          currentTurn: gameResult ? null : nextTurn,
          moveHistory,
          gameResult,
          gameEndReason,
          status: newStatus,
          completedAt,
          whiteTimeRemaining,
          blackTimeRemaining,
          lastClockUpdate: gameResult ? null : now,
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
      });

      // If bot match and game is still in progress, let the bot make its move!
      if (match.isBotMatch && newStatus === 'IN_PROGRESS' && updatedMatch.currentTurn && updatedMatch.fen) {
        const botColor = updatedMatch.currentTurn;
        const botMove = ChessAiService.findBestMove(updatedMatch.fen, match.botDifficulty || 'Medium');

        if (botMove) {
          const botMoveResult = ChessService.makeMove(updatedMatch.fen, {
            from: botMove.from,
            to: botMove.to,
            promotion: botMove.promotion as any,
          });
          if (botMoveResult.success) {
            moveHistory.push({
              from: botMove.from,
              to: botMove.to,
              promotion: botMove.promotion,
              san: botMoveResult.move?.san,
              timestamp: new Date().toISOString(),
              playerColor: botColor,
            });

            if (match.timeControlMinutes && whiteTimeRemaining !== null && blackTimeRemaining !== null) {
              const botElapsed = new Date().getTime() - now.getTime();
              if (botColor === 'WHITE') {
                whiteTimeRemaining = Math.max(0, whiteTimeRemaining - botElapsed);
                if (whiteTimeRemaining === 0) {
                  gameResult = 'BLACK_WIN';
                  gameEndReason = 'TIMEOUT';
                  newStatus = 'COMPLETED';
                  completedAt = new Date();
                } else {
                  whiteTimeRemaining += (match.timeControlIncrement || 0) * 1000;
                }
              } else {
                blackTimeRemaining = Math.max(0, blackTimeRemaining - botElapsed);
                if (blackTimeRemaining === 0) {
                  gameResult = 'WHITE_WIN';
                  gameEndReason = 'TIMEOUT';
                  newStatus = 'COMPLETED';
                  completedAt = new Date();
                } else {
                  blackTimeRemaining += (match.timeControlIncrement || 0) * 1000;
                }
              }
            }

            if (newStatus !== 'COMPLETED') {
              if (botMoveResult.isCheckmate) {
                gameResult = botColor === 'WHITE' ? 'WHITE_WIN' : 'BLACK_WIN';
                gameEndReason = 'CHECKMATE';
                newStatus = 'COMPLETED';
                completedAt = new Date();
              } else if (botMoveResult.isStalemate) {
                gameResult = 'STALEMATE';
                gameEndReason = 'STALEMATE';
                newStatus = 'COMPLETED';
                completedAt = new Date();
              } else if (botMoveResult.isDraw) {
                gameResult = 'DRAW';
                const status = ChessService.getGameStatus(botMoveResult.fen);
                if (status.isInsufficientMaterial) {
                  gameEndReason = 'INSUFFICIENT_MATERIAL';
                } else if (status.isThreefoldRepetition) {
                  gameEndReason = 'THREEFOLD_REPETITION';
                } else {
                  gameEndReason = 'FIFTY_MOVE_RULE';
                }
                newStatus = 'COMPLETED';
                completedAt = new Date();
              }
            }

            const botFinalMatch = await tx.match.update({
              where: { id: matchId },
              data: {
                fen: botMoveResult.fen,
                pgn: botMoveResult.pgn,
                currentTurn: gameResult ? null : (botColor === 'WHITE' ? 'BLACK' : 'WHITE'),
                moveHistory,
                gameResult,
                gameEndReason,
                status: newStatus,
                completedAt,
                whiteTimeRemaining,
                blackTimeRemaining,
                lastClockUpdate: gameResult ? null : new Date(),
              },
              include: {
                players: {
                  include: {
                    user: { select: { id: true, username: true } },
                  },
                },
              },
            });

            return {
              match: botFinalMatch,
              move: botMoveResult.move,
              fen: botMoveResult.fen,
              currentTurn: gameResult ? null : (botColor === 'WHITE' ? 'BLACK' : 'WHITE'),
              isCheck: botMoveResult.isCheck,
              isCheckmate: botMoveResult.isCheckmate,
              isStalemate: botMoveResult.isStalemate,
              isDraw: botMoveResult.isDraw,
              isGameOver: botMoveResult.isGameOver,
              gameResult,
              gameEndReason,
            };
          }
        }
      }

      return {
        match: updatedMatch,
        move: moveResult.move,
        fen: moveResult.fen,
        currentTurn: gameResult ? null : nextTurn,
        isCheck: moveResult.isCheck,
        isCheckmate: moveResult.isCheckmate,
        isStalemate: moveResult.isStalemate,
        isDraw: moveResult.isDraw,
        isGameOver: moveResult.isGameOver,
        gameResult,
        gameEndReason,
      };
    });
  }

  /**
   * Get current game state
   */
  static async getGameState(matchId: string, userId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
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
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if user is in this match
    const isPlayer = match.players.some((p) => p.userId === userId);
    if (!isPlayer) {
      throw new Error('You are not authorized to view this game');
    }

    if (!match.fen) {
      return {
        match,
        fen: null,
        currentTurn: null,
        moveHistory: [],
        gameStatus: null,
      };
    }

    let whiteTimeRemaining = match.whiteTimeRemaining;
    let blackTimeRemaining = match.blackTimeRemaining;
    let gameResult = match.gameResult;
    let gameEndReason = match.gameEndReason;
    let matchStatus = match.status;

    if (match.status === 'IN_PROGRESS' && match.timeControlMinutes && match.lastClockUpdate && match.currentTurn && whiteTimeRemaining !== null && blackTimeRemaining !== null && !match.gameResult) {
      const now = new Date();
      const elapsed = now.getTime() - new Date(match.lastClockUpdate).getTime();
      if (match.currentTurn === 'WHITE') {
        whiteTimeRemaining = Math.max(0, whiteTimeRemaining - elapsed);
        if (whiteTimeRemaining === 0) {
          gameResult = 'BLACK_WIN';
          gameEndReason = 'TIMEOUT';
          matchStatus = 'COMPLETED';
        }
      } else {
        blackTimeRemaining = Math.max(0, blackTimeRemaining - elapsed);
        if (blackTimeRemaining === 0) {
          gameResult = 'WHITE_WIN';
          gameEndReason = 'TIMEOUT';
          matchStatus = 'COMPLETED';
        }
      }

      if (matchStatus === 'COMPLETED' && !match.gameResult) {
        await prisma.match.update({
          where: { id: matchId },
          data: {
            status: 'COMPLETED',
            gameResult,
            gameEndReason,
            whiteTimeRemaining,
            blackTimeRemaining,
            completedAt: now,
            currentTurn: null,
          },
        });
      }
    }

    const gameStatus = ChessService.getGameStatus(match.fen);

    return {
      match: { ...match, status: matchStatus },
      fen: match.fen,
      pgn: match.pgn,
      currentTurn: gameResult ? null : match.currentTurn,
      moveHistory: match.moveHistory,
      gameStatus,
      gameResult,
      gameEndReason,
      whiteTimeRemaining,
      blackTimeRemaining,
      timeControlMinutes: match.timeControlMinutes,
      timeControlIncrement: match.timeControlIncrement,
    };
  }

  /**
   * Get legal moves for a piece at a square
   */
  static async getLegalMoves(matchId: string, userId: string, square: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if user is in this match
    const isPlayer = match.players.some((p) => p.userId === userId);
    if (!isPlayer) {
      throw new Error('You are not authorized to view this game');
    }

    if (!match.fen) {
      throw new Error('Game has not started');
    }

    return ChessService.getLegalMoves(match.fen, square);
  }

  /**
   * Resign from a game
   */
  static async resignGame(matchId: string, userId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { players: true },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (match.status !== 'IN_PROGRESS') {
      throw new Error('Cannot resign from a game that is not in progress');
    }

    // Find player
    const player = match.players.find((p) => p.userId === userId);
    if (!player) {
      throw new Error('You are not in this match');
    }

    // Determine winner (opposite of resigning player)
    const gameResult = player.color === 'WHITE' ? 'BLACK_WIN' : 'WHITE_WIN';

    // Update match
    const updatedMatch = await prisma.match.update({
      where: { id: matchId },
      data: {
        status: 'COMPLETED',
        gameResult,
        gameEndReason: 'RESIGNATION',
        completedAt: new Date(),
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
    });

    return {
      match: updatedMatch,
      gameResult,
      gameEndReason: 'RESIGNATION',
    };
  }
}
