import { Chess, Square as ChessSquare } from 'chess.js';

/**
 * Parse FEN string to get board state
 */
export function parseFen(fen: string): (string | null)[][] {
  try {
    const chess = new Chess(fen);
    const board = chess.board();
    return board.map((row) =>
      row.map((square) => (square ? `${square.color}${square.type}` : null))
    );
  } catch {
    return [];
  }
}

/**
 * Get accessible name for a piece
 */
export function getPieceAccessibleName(piece: string | null): string {
  if (!piece || piece.length !== 2) return 'empty square';

  const color = piece[0] === 'w' ? 'white' : 'black';
  const typeCode = piece[1];
  const typeMap: Record<string, string> = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
    q: 'queen',
    k: 'king',
  };

  return `${color} ${typeMap[typeCode] || 'piece'}`;
}

/**
 * Get piece Unicode symbol
 */
export function getPieceSymbol(piece: string | null): string {
  if (!piece || piece.length !== 2) return '';

  const color = piece[0];
  const type = piece[1];

  const symbols: Record<string, string> = {
    wp: '♙',
    wn: '♘',
    wb: '♗',
    wr: '♖',
    wq: '♕',
    wk: '♔',
    bp: '♟',
    bn: '♞',
    bb: '♝',
    br: '♜',
    bq: '♛',
    bk: '♚',
  };

  return symbols[`${color}${type}`] || '';
}

/**
 * Convert algebraic notation to coordinates
 */
export function squareToCoords(square: string): { row: number; col: number } {
  const col = square.charCodeAt(0) - 97; // 'a' = 0
  const row = 8 - parseInt(square[1]); // '8' = 0
  return { row, col };
}

/**
 * Convert coordinates to algebraic notation
 */
export function coordsToSquare(row: number, col: number): string {
  const file = String.fromCharCode(97 + col); // 0 = 'a'
  const rank = (8 - row).toString(); // 0 = '8'
  return `${file}${rank}`;
}

/**
 * Check if square is light or dark
 */
export function isLightSquare(row: number, col: number): boolean {
  return (row + col) % 2 !== 0;
}

/**
 * Get legal moves for a piece at a square
 */
export function getLegalMovesForSquare(fen: string, square: string): string[] {
  try {
    const chess = new Chess(fen);
    const moves = chess.moves({ square: square as ChessSquare, verbose: true });
    return moves.map((m) => m.to);
  } catch {
    return [];
  }
}

/**
 * Get FEN position at a specific move step for review
 */
export function getFenAtMoveStep(
  moveHistory: Array<{ from: string; to: string; promotion?: string }>,
  step: number
): string {
  const chess = new Chess();
  for (let i = 0; i < step && i < moveHistory.length; i++) {
    const m = moveHistory[i];
    try {
      chess.move({
        from: m.from as ChessSquare,
        to: m.to as ChessSquare,
        promotion: m.promotion as any,
      });
    } catch {
      break;
    }
  }
  return chess.fen();
}
export function formatMoveHistory(
  moveHistory: Array<{ san?: string; playerColor: string }>
): string[] {
  const formatted: string[] = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const whiteMove = moveHistory[i]?.san || '';
    const blackMove = moveHistory[i + 1]?.san || '';
    formatted.push(`${moveNumber}. ${whiteMove} ${blackMove}`.trim());
  }
  return formatted;
}

/**
 * Generate speech announcement for a chess move
 */
export function getMoveSpeechAnnouncement(
  move: { piece?: string; to?: string; san?: string; captured?: string; promotion?: string; flags?: string },
  movingPlayerColor: string,
  viewerColor: string
): string {
  const isMyMove = movingPlayerColor === viewerColor;

  const pieceMap: Record<string, string> = {
    p: 'pawn',
    n: 'knight',
    b: 'bishop',
    r: 'rook',
    q: 'queen',
    k: 'king',
  };

  const pieceName = move.piece ? pieceMap[move.piece] || 'piece' : 'piece';
  const toSquare = move.to ? move.to.toUpperCase() : '';

  // Castling
  if (move.san === 'O-O' || move.flags?.includes('k')) {
    return isMyMove ? 'You castled kingside.' : 'Your opponent castled kingside.';
  }
  if (move.san === 'O-O-O' || move.flags?.includes('q')) {
    return isMyMove ? 'You castled queenside.' : 'Your opponent castled queenside.';
  }

  // Promotion
  if (move.promotion || move.flags?.includes('p') || move.san?.includes('=')) {
    const promoPiece = pieceMap[move.promotion || 'q'] || 'queen';
    return isMyMove
      ? `You promoted a pawn to ${promoPiece}.`
      : `Your opponent promoted a pawn to ${promoPiece}.`;
  }

  // Capture
  if (move.captured || move.san?.includes('x') || move.flags?.includes('c')) {
    const capturedPiece = move.captured ? pieceMap[move.captured] || 'piece' : 'piece';
    return isMyMove
      ? `You captured the ${capturedPiece} on ${toSquare}.`
      : `Your opponent captured your ${capturedPiece} on ${toSquare}.`;
  }

  // Normal move
  return isMyMove
    ? `You moved ${pieceName} to ${toSquare}.`
    : `Your opponent moved ${pieceName} to ${toSquare}.`;
}

/**
 * Generate checkmate speech announcement
 */
export function getCheckmateAnnouncement(winningColor: string, viewerColor: string): string {
  const iWon = winningColor === viewerColor;
  return iWon
    ? 'Checkmate! Congratulations, you have won the game.'
    : 'Checkmate! Your opponent has won the game.';
}
