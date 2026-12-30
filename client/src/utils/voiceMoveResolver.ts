import { Chess, Square as ChessSquare } from 'chess.js';
import { ChessCommand, MoveCommand, CaptureCommand } from '../services/chessCommandParser.service';
import type { ChessMove } from '../types/chess';

export interface ResolutionResult {
  success: boolean;
  move?: ChessMove;
  clarificationNeeded?: string;
  infoResponse?: string;
  error?: string;
}

export interface VoiceLogRecord {
  originalSpeech: string;
  normalizedSpeech: string;
  correctedTerminology: string;
  commandCategory: string;
  detectedPieceType?: string;
  sourceSquare?: string;
  destinationSquare?: string;
  currentPlayerTurn: string;
  boardFen: string;
  availableLegalMoves: string[];
  matchingLegalMoves: string[];
  selectedMove?: string;
  executionResult: 'SUCCESS' | 'REJECTED' | 'CLARIFICATION';
  rejectionReason?: string;
}

export class VoiceMoveResolver {
  private static lastLog: VoiceLogRecord | null = null;

  public static getLastLog(): VoiceLogRecord | null {
    return VoiceMoveResolver.lastLog;
  }

  /**
   * Resolves a ChessCommand against the current board FEN and player color
   * with full structured logging covering all 14 required development checkpoints.
   */
  public static resolveCommand(
    command: ChessCommand,
    fen: string,
    playerColor: 'WHITE' | 'BLACK'
  ): ResolutionResult {
    const chess = new Chess(fen);
    const currentTurn = chess.turn() === 'w' ? 'WHITE' : 'BLACK';
    const legalMovesVerbose = chess.moves({ verbose: true });
    const availableLegalMoves = legalMovesVerbose.map((m) => m.san);

    const hasSourceAndDest = (cmd: ChessCommand): cmd is MoveCommand | CaptureCommand => {
      return (cmd.type === 'MOVE' || cmd.type === 'CAPTURE') && 'source' in cmd && typeof cmd.source === 'string';
    };

    const hasDest = (cmd: ChessCommand): cmd is MoveCommand | CaptureCommand => {
      return (cmd.type === 'MOVE' || cmd.type === 'CAPTURE') && 'destination' in cmd && typeof cmd.destination === 'string';
    };

    const sourceSquare = hasSourceAndDest(command) ? command.source : undefined;
    const destSquare = hasDest(command) ? command.destination : undefined;
    const pieceType = 'piece' in command ? command.piece : undefined;

    const logRecord: VoiceLogRecord = {
      originalSpeech: 'rawText' in command ? command.rawText : JSON.stringify(command),
      normalizedSpeech: command.type,
      correctedTerminology: command.type,
      commandCategory: command.type,
      detectedPieceType: pieceType,
      sourceSquare,
      destinationSquare: destSquare,
      currentPlayerTurn: currentTurn,
      boardFen: fen,
      availableLegalMoves,
      matchingLegalMoves: [],
      executionResult: 'REJECTED',
    };

    // Check turn
    if (command.type !== 'GAME_INFO' && command.type !== 'GAME_CONTROL' && currentTurn !== playerColor) {
      logRecord.rejectionReason = "It's not your turn.";
      VoiceMoveResolver.lastLog = logRecord;
      console.debug('[Voice Pipeline Log]', logRecord);
      return {
        success: false,
        error: "It's not your turn.",
      };
    }

    switch (command.type) {
      case 'GAME_CONTROL':
        logRecord.executionResult = 'SUCCESS';
        VoiceMoveResolver.lastLog = logRecord;
        if (command.action === 'RESIGN') {
          return { success: false, infoResponse: 'Please use the Resign button to confirm resignation.' };
        }
        return { success: false, infoResponse: 'Command acknowledged.' };

      case 'GAME_INFO':
        logRecord.executionResult = 'SUCCESS';
        VoiceMoveResolver.lastLog = logRecord;
        if (command.query === 'TURN') {
          return { success: false, infoResponse: `It is currently ${currentTurn.toLowerCase()}'s turn.` };
        }
        if (command.query === 'CHECK') {
          const inCheck = chess.inCheck();
          return { success: false, infoResponse: inCheck ? 'Warning! Your king is in check.' : 'Your king is not in check.' };
        }
        if (command.query === 'LAST_MOVE') {
          const history = chess.history({ verbose: true });
          const last = history[history.length - 1];
          return {
            success: false,
            infoResponse: last ? `Last move: ${last.san}` : 'No moves made yet.',
          };
        }
        return { success: false, infoResponse: `Game status requested: ${command.query}` };

      case 'CASTLE': {
        logRecord.executionResult = 'SUCCESS';
        VoiceMoveResolver.lastLog = logRecord;
        const [from, to] = command.side === 'KINGSIDE'
          ? (playerColor === 'WHITE' ? ['e1', 'g1'] : ['e8', 'g8'])
          : (playerColor === 'WHITE' ? ['e1', 'c1'] : ['e8', 'c8']);

        return {
          success: true,
          move: { from, to },
        };
      }

      case 'PROMOTION': {
        logRecord.rejectionReason = 'Please specify the move destination before promoting.';
        logRecord.executionResult = 'CLARIFICATION';
        VoiceMoveResolver.lastLog = logRecord;
        return {
          success: false,
          clarificationNeeded: 'Please specify the move destination before promoting.',
        };
      }

      case 'MOVE':
      case 'CAPTURE': {
        if (!destSquare) {
          const err = 'Destination square not specified.';
          logRecord.rejectionReason = err;
          VoiceMoveResolver.lastLog = logRecord;
          return { success: false, error: err };
        }

        const dest = destSquare as ChessSquare;
        const targetPieceType = pieceType ? pieceType.toLowerCase().charAt(0) : undefined;

        // 1. If source is specified, validate source piece
        if (sourceSquare) {
          const source = sourceSquare as ChessSquare;
          const pieceAtSource = chess.get(source);
          if (!pieceAtSource) {
            const err = `There is no piece on ${source.toUpperCase()}.`;
            logRecord.rejectionReason = err;
            VoiceMoveResolver.lastLog = logRecord;
            console.debug('[Voice Pipeline Log]', logRecord);
            return { success: false, error: err };
          }
          const expectedColorChar = playerColor === 'WHITE' ? 'w' : 'b';
          if (pieceAtSource.color !== expectedColorChar) {
            const err = `That is not your piece on ${source.toUpperCase()}.`;
            logRecord.rejectionReason = err;
            VoiceMoveResolver.lastLog = logRecord;
            console.debug('[Voice Pipeline Log]', logRecord);
            return { success: false, error: err };
          }

          const matchingMove = legalMovesVerbose.find((m) => m.from === source && m.to === dest);
          if (!matchingMove) {
            const err = `I understood ${source.toUpperCase()} to ${dest.toUpperCase()}, but that move is not legal in the current position.`;
            logRecord.rejectionReason = err;
            VoiceMoveResolver.lastLog = logRecord;
            console.debug('[Voice Pipeline Log]', logRecord);
            return { success: false, error: err };
          }

          logRecord.matchingLegalMoves = [matchingMove.san];
          logRecord.selectedMove = matchingMove.san;
          logRecord.executionResult = 'SUCCESS';
          VoiceMoveResolver.lastLog = logRecord;
          console.debug('[Voice Pipeline Log]', logRecord);

          const moveResult: ChessMove = {
            from: matchingMove.from,
            to: matchingMove.to,
          };
          if (matchingMove.promotion) {
            moveResult.promotion = matchingMove.promotion as 'q' | 'r' | 'b' | 'n';
          }
          return { success: true, move: moveResult };
        }

        // 2. Destination-only / piece + destination resolution
        let matchingMoves = legalMovesVerbose.filter((m) => {
          if (m.to !== dest) return false;
          if (targetPieceType && m.piece !== targetPieceType) return false;
          return true;
        });

        if (matchingMoves.length === 0 && !targetPieceType && dest) {
          matchingMoves = legalMovesVerbose.filter((m) => m.to === dest);
        }

        logRecord.matchingLegalMoves = matchingMoves.map((m) => m.san);

        if (matchingMoves.length === 0) {
          const pieceDesc = pieceType ? `for ${pieceType.toLowerCase()}` : '';
          const err = `No legal move found ${pieceDesc} to ${dest.toUpperCase()}.`;
          logRecord.rejectionReason = err;
          VoiceMoveResolver.lastLog = logRecord;
          console.debug('[Voice Pipeline Log]', logRecord);
          return { success: false, error: err };
        }

        if (matchingMoves.length > 1) {
          const fromSquares = matchingMoves.map((m) => m.from.toUpperCase()).join(' or ');
          const pieceName = pieceType ? pieceType.toLowerCase() : 'pieces';
          const clarification = `Multiple ${pieceName} can move to ${dest.toUpperCase()}. Which one do you mean? Please specify starting from ${fromSquares}.`;
          logRecord.rejectionReason = 'Ambiguous move';
          logRecord.executionResult = 'CLARIFICATION';
          VoiceMoveResolver.lastLog = logRecord;
          console.debug('[Voice Pipeline Log]', logRecord);
          return { success: false, clarificationNeeded: clarification };
        }

        const chosen = matchingMoves[0];
        logRecord.selectedMove = chosen.san;
        logRecord.executionResult = 'SUCCESS';
        VoiceMoveResolver.lastLog = logRecord;
        console.debug('[Voice Pipeline Log]', logRecord);

        const moveResult: ChessMove = {
          from: chosen.from,
          to: chosen.to,
        };

        if (chosen.promotion) {
          moveResult.promotion = chosen.promotion as 'q' | 'r' | 'b' | 'n';
        }

        return {
          success: true,
          move: moveResult,
        };
      }

      case 'UNKNOWN':
      default: {
        const errMsg = 'clarificationMessage' in command ? command.clarificationMessage : 'Unknown command.';
        logRecord.rejectionReason = errMsg;
        VoiceMoveResolver.lastLog = logRecord;
        console.debug('[Voice Pipeline Log]', logRecord);
        return {
          success: false,
          error: errMsg,
        };
      }
    }
  }
}
