export interface ChessMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface GameStatus {
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isGameOver: boolean;
  isInsufficientMaterial: boolean;
  isThreefoldRepetition: boolean;
}

export interface MoveHistoryEntry {
  from: string;
  to: string;
  promotion?: string;
  san?: string;
  timestamp: string;
  playerColor: 'WHITE' | 'BLACK';
}

export interface ChessPiece {
  type: 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
  color: 'w' | 'b';
}

export type Square = string | null;
export type Board = Square[][];

export interface GameState {
  fen: string | null;
  pgn?: string | null;
  currentTurn: 'WHITE' | 'BLACK' | null;
  moveHistory: MoveHistoryEntry[];
  gameStatus: GameStatus | null;
  gameResult?: 'WHITE_WIN' | 'BLACK_WIN' | 'DRAW' | 'STALEMATE' | null;
  gameEndReason?: string | null;
  whiteTimeRemaining?: number | null;
  blackTimeRemaining?: number | null;
}
