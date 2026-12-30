import { Chess, Square, Move, PieceSymbol } from 'chess.js';
import type { PlayerColor } from '@prisma/client';

export interface ChessMove {
  from: string;
  to: string;
  promotion?: PieceSymbol;
}

export interface MoveResult {
  success: boolean;
  fen: string;
  pgn: string;
  move?: Move;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isGameOver: boolean;
}

export interface LegalMovesResult {
  square: string;
  moves: string[];
}

export class ChessService {
  /**
   * Initialize a new chess game
   */
  static initializeGame(): { fen: string; pgn: string } {
    const chess = new Chess();
    return {
      fen: chess.fen(),
      pgn: chess.pgn(),
    };
  }

  /**
   * Validate and make a move
   */
  static makeMove(currentFen: string, move: ChessMove): MoveResult {
    const chess = new Chess(currentFen);

    try {
      const result = chess.move({
        from: move.from as Square,
        to: move.to as Square,
        promotion: move.promotion,
      });

      if (!result) {
        return {
          success: false,
          fen: currentFen,
          pgn: chess.pgn(),
          isCheck: false,
          isCheckmate: false,
          isStalemate: false,
          isDraw: false,
          isGameOver: false,
        };
      }

      return {
        success: true,
        fen: chess.fen(),
        pgn: chess.pgn(),
        move: result,
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isStalemate: chess.isStalemate(),
        isDraw: chess.isDraw(),
        isGameOver: chess.isGameOver(),
      };
    } catch (error) {
      return {
        success: false,
        fen: currentFen,
        pgn: chess.pgn(),
        isCheck: false,
        isCheckmate: false,
        isStalemate: false,
        isDraw: false,
        isGameOver: false,
      };
    }
  }

  /**
   * Get legal moves for a piece at a square
   */
  static getLegalMoves(currentFen: string, square: string): LegalMovesResult {
    const chess = new Chess(currentFen);
    const moves = chess.moves({ square: square as Square, verbose: true });

    return {
      square,
      moves: moves.map((m) => m.to),
    };
  }

  /**
   * Get all legal moves for the current position
   */
  static getAllLegalMoves(currentFen: string): string[] {
    const chess = new Chess(currentFen);
    return chess.moves();
  }

  /**
   * Get current turn from FEN
   */
  static getCurrentTurn(fen: string): PlayerColor {
    const chess = new Chess(fen);
    return chess.turn() === 'w' ? 'WHITE' : 'BLACK';
  }

  /**
   * Check if the game is over
   */
  static isGameOver(fen: string): boolean {
    const chess = new Chess(fen);
    return chess.isGameOver();
  }

  /**
   * Get game status
   */
  static getGameStatus(fen: string): {
    isCheck: boolean;
    isCheckmate: boolean;
    isStalemate: boolean;
    isDraw: boolean;
    isGameOver: boolean;
    isInsufficientMaterial: boolean;
    isThreefoldRepetition: boolean;
  } {
    const chess = new Chess(fen);
    return {
      isCheck: chess.isCheck(),
      isCheckmate: chess.isCheckmate(),
      isStalemate: chess.isStalemate(),
      isDraw: chess.isDraw(),
      isGameOver: chess.isGameOver(),
      isInsufficientMaterial: chess.isInsufficientMaterial(),
      isThreefoldRepetition: chess.isThreefoldRepetition(),
    };
  }

  /**
   * Validate FEN string
   */
  static isValidFen(fen: string): boolean {
    try {
      new Chess(fen);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get board state as 2D array
   */
  static getBoardState(fen: string): (string | null)[][] {
    const chess = new Chess(fen);
    const board = chess.board();
    return board.map((row) => row.map((square) => (square ? `${square.color}${square.type}` : null)));
  }
}
