/**
 * Chess NLP Command Parser Service
 * Converts recognized speech text into structured, deterministic chess commands.
 */

export type PieceType = 'KING' | 'QUEEN' | 'ROOK' | 'BISHOP' | 'KNIGHT' | 'PAWN';
export type CastleSide = 'KINGSIDE' | 'QUEENSIDE';
export type GameQuery = 'LAST_MOVE' | 'CURRENT_POSITION' | 'TURN' | 'CHECK' | 'GAME_OVER';
export type GameAction = 'RESIGN' | 'CANCEL' | 'STOP_LISTENING';

export interface MoveCommand {
  type: 'MOVE';
  piece?: PieceType;
  source?: string;
  destination: string;
}

export interface CaptureCommand {
  type: 'CAPTURE';
  piece?: PieceType;
  source?: string;
  destination: string;
}

export interface CastleCommand {
  type: 'CASTLE';
  side: CastleSide;
}

export interface PromotionCommand {
  type: 'PROMOTION';
  promotionPiece: PieceType;
}

export interface GameInfoCommand {
  type: 'GAME_INFO';
  query: GameQuery;
}

export interface GameControlCommand {
  type: 'GAME_CONTROL';
  action: GameAction;
}

export interface UnknownCommand {
  type: 'UNKNOWN';
  rawText: string;
  clarificationMessage: string;
}

export type ChessCommand =
  | MoveCommand
  | CaptureCommand
  | CastleCommand
  | PromotionCommand
  | GameInfoCommand
  | GameControlCommand
  | UnknownCommand;

export class ChessCommandParser {
  /**
   * Normalizes spoken text for robust NLP parsing, handling ASR homophones,
   * phonetic coordinates, spoken rank/file variations, and natural language corrections.
   */
  public static normalizeText(text: string): string {
    if (!text) return '';
    let cleaned = text.toLowerCase().trim();

    // Handle natural language corrections / final intent extraction
    const correctionMatch = cleaned.match(/\b(actually|meant|no wait|i meant|sorry i meant|change that to|no move)\b\s*(.*)$/);
    if (correctionMatch && correctionMatch[2]) {
      cleaned = correctionMatch[2].trim();
    }

    // 1. Correct common ASR misrecognitions and chess homophones
    cleaned = cleaned
      .replace(/\bporn\b/g, 'pawn')
      .replace(/\bnight'?s?\b/g, 'knight')
      .replace(/\bhorse\b/g, 'knight')
      .replace(/\bsoldier\b/g, 'pawn')
      .replace(/\blook'?s?\b/g, 'rook')
      .replace(/\bclean'?s?\b/g, 'queen')
      .replace(/\bbeing'?s?\b/g, 'king')
      .replace(/\bbishops?\b/g, 'bishop');

    // 2. Number word normalizations
    cleaned = cleaned
      .replace(/\b(tree|free)\b/g, '3')
      .replace(/\b(for|fore)\b/g, '4')
      .replace(/\b(to|too)\b/g, '2');

    // 3. Phonetic files normalization
    cleaned = cleaned
      .replace(/\b(ay|eh)\b/g, 'a')
      .replace(/\bbee\b/g, 'b')
      .replace(/\bsee\b/g, 'c')
      .replace(/\bdee\b/g, 'd')
      .replace(/\beee?\b/g, 'e')
      .replace(/\beff\b/g, 'f')
      .replace(/\bgee\b/g, 'g')
      .replace(/\baitch\b/g, 'h');

    // 4. Combine rank words or digit words like "e two" -> "e2", "a one" -> "a1"
    cleaned = cleaned
      .replace(/\b([a-h])\s+(one|two|three|four|five|six|seven|eight)\b/g, (_, file, rank) => {
        const rankMap: Record<string, string> = {
          one: '1', two: '2', three: '3', four: '4',
          five: '5', six: '6', seven: '7', eight: '8',
        };
        return `${file}${rankMap[rank] || rank}`;
      })
      .replace(/\b([a-h])\s*(1|2|3|4|5|6|7|8)\b/g, '$1$2');

    // 5. Remove non-essential filler words
    cleaned = cleaned
      .replace(/\b(can you|please|i want to|i would like to|kindly|lets|let us|my|the|over to|put on|forward)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return cleaned;
  }

  /**
   * Extracts piece type from text including synonyms
   */
  public static extractPiece(text: string): PieceType | undefined {
    if (/\b(king)\b/.test(text)) return 'KING';
    if (/\b(queen)\b/.test(text)) return 'QUEEN';
    if (/\b(rook|castle piece)\b/.test(text)) return 'ROOK';
    if (/\b(bishop)\b/.test(text)) return 'BISHOP';
    if (/\b(knight|horse)\b/.test(text)) return 'KNIGHT';
    if (/\b(pawn|soldier)\b/.test(text)) return 'PAWN';
    return undefined;
  }

  /**
   * Extracts all valid chess squares (a1 - h8) found in the text
   */
  public static extractSquares(text: string): string[] {
    const matches = text.match(/\b([a-h][1-8])\b/g);
    return matches ? matches : [];
  }

  /**
   * Parses recognized speech into a structured ChessCommand
   */
  public static parseCommand(rawText: string): ChessCommand {
    const normalized = this.normalizeText(rawText);

    if (!normalized) {
      return {
        type: 'UNKNOWN',
        rawText,
        clarificationMessage: 'No speech recognized. Please try speaking a command.',
      };
    }

    // 1. Game Control Intents
    if (/\b(resign|give up)\b/.test(normalized)) {
      return { type: 'GAME_CONTROL', action: 'RESIGN' };
    }
    if (/\b(cancel|nevermind|abort)\b/.test(normalized)) {
      return { type: 'GAME_CONTROL', action: 'CANCEL' };
    }
    if (/\b(stop listening|stop speech|quiet)\b/.test(normalized)) {
      return { type: 'GAME_CONTROL', action: 'STOP_LISTENING' };
    }

    // 2. Castling Intents
    if (/\b(castle|castling)\b/.test(normalized)) {
      if (/\b(queenside|long|queens side)\b/.test(normalized)) {
        return { type: 'CASTLE', side: 'QUEENSIDE' };
      }
      return { type: 'CASTLE', side: 'KINGSIDE' };
    }
    if (/\b(short castle)\b/.test(normalized)) return { type: 'CASTLE', side: 'KINGSIDE' };
    if (/\b(long castle)\b/.test(normalized)) return { type: 'CASTLE', side: 'QUEENSIDE' };

    // 3. Promotion Intent
    if (/\b(promote|promotion)\b/.test(normalized)) {
      const piece = this.extractPiece(normalized) || 'QUEEN';
      return { type: 'PROMOTION', promotionPiece: piece };
    }

    // 4. Game Information Queries
    if (/\b(last move|previous move|what was the last)\b/.test(normalized)) {
      return { type: 'GAME_INFO', query: 'LAST_MOVE' };
    }
    if (/\b(position|board status|FEN)\b/.test(normalized)) {
      return { type: 'GAME_INFO', query: 'CURRENT_POSITION' };
    }
    if (/\b(whose turn|turn|who is playing)\b/.test(normalized)) {
      return { type: 'GAME_INFO', query: 'TURN' };
    }
    if (/\b(check|in check)\b/.test(normalized)) {
      return { type: 'GAME_INFO', query: 'CHECK' };
    }
    if (/\b(game over|is the game over)\b/.test(normalized)) {
      return { type: 'GAME_INFO', query: 'GAME_OVER' };
    }

    // 5. Move / Capture Intent with source and destination square support
    const isCapture = /\b(takes|capture|captures|taking|take)\b/.test(normalized);
    const piece = this.extractPiece(normalized);
    const squares = this.extractSquares(normalized);

    if (squares.length >= 2) {
      const source = squares[0];
      const destination = squares[1];
      if (isCapture) {
        return { type: 'CAPTURE', piece, source, destination };
      }
      return { type: 'MOVE', piece, source, destination };
    }

    if (squares.length === 1) {
      const destination = squares[0];
      if (isCapture) {
        return { type: 'CAPTURE', piece, destination };
      }
      return { type: 'MOVE', piece, destination };
    }

    if (piece) {
      return {
        type: 'UNKNOWN',
        rawText,
        clarificationMessage: 'Which square should I move your ' + piece.toLowerCase() + ' to?',
      };
    }

    return {
      type: 'UNKNOWN',
      rawText,
      clarificationMessage: 'Could not understand chess command. Try saying "Knight to F3" or "Castle kingside".',
    };
  }
}
