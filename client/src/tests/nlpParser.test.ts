import { describe, it, expect } from 'vitest';
import { ChessCommandParser } from '../services/chessCommandParser.service';
import { VoiceMoveResolver } from '../utils/voiceMoveResolver';

describe('ChessCommandParser & VoiceMoveResolver', () => {
  describe('Normal Moves & Spoken Coordinates', () => {
    it('should parse "Move pawn to E4"', () => {
      const cmd = ChessCommandParser.parseCommand('Move pawn to E4');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'PAWN',
        destination: 'e4',
      });
    });

    it('should parse "Knight to F3" and synonyms ("horse")', () => {
      const cmd1 = ChessCommandParser.parseCommand('Knight to F3');
      const cmd2 = ChessCommandParser.parseCommand('Move the horse to f3');
      expect(cmd1).toEqual({ type: 'MOVE', piece: 'KNIGHT', destination: 'f3' });
      expect(cmd2).toEqual({ type: 'MOVE', piece: 'KNIGHT', destination: 'f3' });
    });

    it('should parse spoken squares like "e four", "A one", "see three", "E two to E four"', () => {
      expect(ChessCommandParser.parseCommand('Move bishop to e four')).toEqual({
        type: 'MOVE',
        piece: 'BISHOP',
        destination: 'e4',
      });
      expect(ChessCommandParser.parseCommand('Move from A one to A two')).toEqual({
        type: 'MOVE',
        piece: undefined,
        source: 'a1',
        destination: 'a2',
      });
      expect(ChessCommandParser.parseCommand('see three')).toEqual({
        type: 'MOVE',
        piece: undefined,
        destination: 'c3',
      });
      expect(ChessCommandParser.parseCommand('Move e two to e four')).toEqual({
        type: 'MOVE',
        piece: undefined,
        source: 'e2',
        destination: 'e4',
      });
    });

    it('should parse rook and queen moves', () => {
      expect(ChessCommandParser.parseCommand('Move queen to H5')).toEqual({
        type: 'MOVE',
        piece: 'QUEEN',
        destination: 'h5',
      });
      expect(ChessCommandParser.parseCommand('Put my rook on A1')).toEqual({
        type: 'MOVE',
        piece: 'ROOK',
        destination: 'a1',
      });
    });
  });

  describe('ASR Homophone Corrections (Porn, Night, Look, Clean, Being, Bishops)', () => {
    it('should correct "porn" to "pawn"', () => {
      const cmd = ChessCommandParser.parseCommand('Move porn from e2 to e4');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'PAWN',
        source: 'e2',
        destination: 'e4',
      });
    });

    it('should correct "night" to "knight"', () => {
      const cmd = ChessCommandParser.parseCommand('night to f3');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'KNIGHT',
        destination: 'f3',
      });
    });

    it('should correct "look" to "rook"', () => {
      const cmd = ChessCommandParser.parseCommand('look to e1');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'ROOK',
        destination: 'e1',
      });
    });

    it('should correct "clean" to "queen"', () => {
      const cmd = ChessCommandParser.parseCommand('clean to d1');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'QUEEN',
        destination: 'd1',
      });
    });

    it('should correct "being" to "king"', () => {
      const cmd = ChessCommandParser.parseCommand('being to e2');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'KING',
        destination: 'e2',
      });
    });

    it('should correct "bishops" to "bishop"', () => {
      const cmd = ChessCommandParser.parseCommand('bishops to c4');
      expect(cmd).toEqual({
        type: 'MOVE',
        piece: 'BISHOP',
        destination: 'c4',
      });
    });
  });

  describe('Captures', () => {
    it('should parse captures correctly', () => {
      expect(ChessCommandParser.parseCommand('Knight takes E5')).toEqual({
        type: 'CAPTURE',
        piece: 'KNIGHT',
        destination: 'e5',
      });
      expect(ChessCommandParser.parseCommand('Capture the pawn on D5')).toEqual({
        type: 'CAPTURE',
        piece: 'PAWN',
        destination: 'd5',
      });
      expect(ChessCommandParser.parseCommand('Bishop captures C4')).toEqual({
        type: 'CAPTURE',
        piece: 'BISHOP',
        destination: 'c4',
      });
    });
  });

  describe('Castling & Promotion', () => {
    it('should parse castling commands', () => {
      expect(ChessCommandParser.parseCommand('Castle kingside')).toEqual({
        type: 'CASTLE',
        side: 'KINGSIDE',
      });
      expect(ChessCommandParser.parseCommand('Short castle')).toEqual({
        type: 'CASTLE',
        side: 'KINGSIDE',
      });
      expect(ChessCommandParser.parseCommand('Castle queenside')).toEqual({
        type: 'CASTLE',
        side: 'QUEENSIDE',
      });
      expect(ChessCommandParser.parseCommand('Long castle')).toEqual({
        type: 'CASTLE',
        side: 'QUEENSIDE',
      });
    });

    it('should parse promotion intents', () => {
      expect(ChessCommandParser.parseCommand('Promote to queen')).toEqual({
        type: 'PROMOTION',
        promotionPiece: 'QUEEN',
      });
    });
  });

  describe('Voice Move Resolver & Board Integration', () => {
    const startingFen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1'; // White played e4, Black turn

    it('should successfully resolve black move "e7 to e5" on black turn', () => {
      const cmd = ChessCommandParser.parseCommand('e7 to e5');
      const res = VoiceMoveResolver.resolveCommand(cmd, startingFen, 'BLACK');
      expect(res.success).toBe(true);
      expect(res.move).toEqual({ from: 'e7', to: 'e5' });
    });

    it('should reject move if not player turn', () => {
      const cmd = ChessCommandParser.parseCommand('e7 to e5');
      const res = VoiceMoveResolver.resolveCommand(cmd, startingFen, 'WHITE');
      expect(res.success).toBe(false);
      expect(res.error).toBe("It's not your turn.");
    });

    it('should handle destination-only move resolution like "pawn to h6"', () => {
      const cmd = ChessCommandParser.parseCommand('pawn to h6');
      const res = VoiceMoveResolver.resolveCommand(cmd, startingFen, 'BLACK');
      expect(res.success).toBe(true);
      expect(res.move).toEqual({ from: 'h7', to: 'h6' });
    });

    it('should detect no piece at source error', () => {
      const cmd = ChessCommandParser.parseCommand('e3 to e4');
      const res = VoiceMoveResolver.resolveCommand(cmd, startingFen, 'BLACK');
      expect(res.success).toBe(false);
      expect(res.error).toContain('no piece on E3');
    });

    it('should record structured development logging', () => {
      const cmd = ChessCommandParser.parseCommand('porn from e7 to e5');
      VoiceMoveResolver.resolveCommand(cmd, startingFen, 'BLACK');
      const log = VoiceMoveResolver.getLastLog();
      expect(log).not.toBeNull();
      expect(log?.currentPlayerTurn).toBe('BLACK');
      expect(log?.selectedMove).toBe('e5');
      expect(log?.executionResult).toBe('SUCCESS');
    });
  });
});
