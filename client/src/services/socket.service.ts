import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/api';

class SocketClientService {
  private socket: Socket | null = null;

  public connect(token: string): Socket {
    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    const baseUrl = API_BASE_URL.replace('/api', '');

    this.socket = io(baseUrl, {
      auth: { token },
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      console.log('[SocketClient] Connected to server');
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[SocketClient] Disconnected:', reason);
    });

    return this.socket;
  }

  public joinMatch(matchId: string) {
    if (this.socket) {
      this.socket.emit('join_match', { matchId });
    }
  }

  public leaveMatch(matchId: string) {
    if (this.socket) {
      this.socket.emit('leave_match', { matchId });
    }
  }

  public onMoveConfirmed(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('move_confirmed', callback);
    }
  }

  public onGameCompleted(callback: (data: any) => void) {
    if (this.socket) {
      this.socket.on('game_completed', callback);
    }
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketService = new SocketClientService();
