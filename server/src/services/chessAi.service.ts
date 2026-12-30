import { Chess } from 'chess.js';

export class ChessAiService {
  private static pieceValues: Record<string, number> = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000,
  };

  private static pawnTable = [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ];

  private static knightTable = [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50],
  ];

  private static bishopTable = [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20],
  ];

  private static rookTable = [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0],
  ];

  private static queenTable = [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [ -5,  0,  5,  5,  5,  5,  0, -5],
    [  0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20],
  ];

  private static getPieceValue(type: string, color: string, r: number, c: number): number {
    const base = this.pieceValues[type] || 0;
    let pst = 0;
    const row = color === 'w' ? r : 7 - r;
    const col = c;

    switch (type) {
      case 'p': pst = this.pawnTable[row][col]; break;
      case 'n': pst = this.knightTable[row][col]; break;
      case 'b': pst = this.bishopTable[row][col]; break;
      case 'r': pst = this.rookTable[row][col]; break;
      case 'q': pst = this.queenTable[row][col]; break;
      case 'k': pst = 0; break;
    }
    return base + pst;
  }

  private static evaluateBoard(chess: Chess): number {
    let totalEvaluation = 0;
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece) {
          const val = this.getPieceValue(piece.type, piece.color, r, c);
          totalEvaluation += piece.color === 'w' ? val : -val;
        }
      }
    }
    const jitter = (Math.random() - 0.5) * 4;
    const score = (chess.turn() === 'w' ? totalEvaluation : -totalEvaluation) + jitter;
    return score;
  }

  private static minimax(
    chess: Chess,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): { score: number; move: any | null } {
    if (depth === 0 || chess.isGameOver()) {
      return { score: this.evaluateBoard(chess), move: null };
    }

    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) {
      return { score: this.evaluateBoard(chess), move: null };
    }

    moves.sort((a, b) => {
      const aVal = a.captured ? (this.pieceValues[a.captured] || 0) : 0;
      const bVal = b.captured ? (this.pieceValues[b.captured] || 0) : 0;
      return bVal - aVal;
    });

    let bestMove = moves[0];

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        chess.move(move);
        const evaluation = this.minimax(chess, depth - 1, alpha, beta, false).score;
        chess.undo();
        if (evaluation > maxEval) {
          maxEval = evaluation;
          bestMove = move;
        }
        alpha = Math.max(alpha, evaluation);
        if (beta <= alpha) break;
      }
      return { score: maxEval, move: bestMove };
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        chess.move(move);
        const evaluation = this.minimax(chess, depth - 1, alpha, beta, true).score;
        chess.undo();
        if (evaluation < minEval) {
          minEval = evaluation;
          bestMove = move;
        }
        beta = Math.min(beta, evaluation);
        if (beta <= alpha) break;
      }
      return { score: minEval, move: bestMove };
    }
  }

  public static findBestMove(
    fen: string,
    difficulty: string
  ): { from: string; to: string; promotion?: string } | null {
    const chess = new Chess(fen);
    const moves = chess.moves({ verbose: true });
    if (moves.length === 0) return null;

    let depth = 2;
    if (difficulty === 'Beginner') depth = 1;
    else if (difficulty === 'Easy') depth = 2;
    else if (difficulty === 'Medium') depth = 3;
    else if (difficulty === 'Hard') depth = 4;
    else if (difficulty === 'Expert') depth = 5;

    if (difficulty === 'Beginner' && Math.random() < 0.4) {
      const randMove = moves[Math.floor(Math.random() * moves.length)];
      return { from: randMove.from, to: randMove.to, promotion: randMove.promotion };
    }

    const result = this.minimax(chess, depth, -Infinity, Infinity, true);
    if (result.move) {
      return {
        from: result.move.from,
        to: result.move.to,
        promotion: result.move.promotion,
      };
    }

    const fallback = moves[0];
    return { from: fallback.from, to: fallback.to, promotion: fallback.promotion };
  }
}
