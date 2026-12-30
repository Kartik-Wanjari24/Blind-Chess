import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { TokenService } from './token.service.js';
import prisma from '../config/database.js';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  username?: string;
}

export class SocketService {
  private static io: Server | null = null;

  public static initialize(httpServer: HttpServer): Server {
    if (this.io) {
      return this.io;
    }

    const io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
    });

    // JWT Authentication middleware for Socket.IO
    io.use((socket: AuthenticatedSocket, next) => {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication error: Token required'));
      }

      const payload = TokenService.verifyAccessToken(token);
      if (!payload) {
        return next(new Error('Authentication error: Invalid token'));
      }

      socket.userId = payload.userId;
      socket.username = payload.username;
      next();
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
      const userId = socket.userId;

      // Join Match Room
      socket.on('join_match', async ({ matchId }: { matchId: string }) => {
        if (!matchId || !userId) return;

        try {
          // Verify user is a player in this match
          const matchPlayer = await prisma.matchPlayer.findUnique({
            where: { matchId_userId: { matchId, userId } },
          });

          if (!matchPlayer) {
            socket.emit('error', { message: 'Unauthorized to join this match room' });
            return;
          }

          socket.join(`match:${matchId}`);
          console.log(`[Socket] User ${userId} joined room match:${matchId}`);

          // Notify room participant connected
          socket.to(`match:${matchId}`).emit('player_connected', { userId });
        } catch (error) {
          console.error('[Socket] Join match error:', error);
        }
      });

      // Leave Match Room
      socket.on('leave_match', ({ matchId }: { matchId: string }) => {
        if (!matchId) return;
        socket.leave(`match:${matchId}`);
        socket.to(`match:${matchId}`).emit('player_disconnected', { userId });
      });

      socket.on('disconnect', () => {
        if (userId) {
          console.log(`[Socket] User disconnected: ${userId}`);
        }
      });
    });

    this.io = io;
    return io;
  }

  public static getIO(): Server {
    if (!this.io) {
      throw new Error('Socket.IO not initialized');
    }
    return this.io;
  }

  /**
   * Broadcast move confirmation & opponent move to match room
   */
  public static broadcastMove(matchId: string, moveData: any) {
    if (!this.io) return;
    this.io.to(`match:${matchId}`).emit('move_confirmed', moveData);
  }

  /**
   * Broadcast game over / checkmate
   */
  public static broadcastGameOver(matchId: string, resultData: any) {
    if (!this.io) return;
    this.io.to(`match:${matchId}`).emit('game_completed', resultData);
  }
}
