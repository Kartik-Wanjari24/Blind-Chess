import { describe, it, expect } from 'vitest';
import { RoomCodeService } from '../services/roomCode.service.js';

describe('RoomCodeService & Match Rules', () => {
  it('should generate a valid 6-character room code', () => {
    const code = RoomCodeService.generateRoomCode();
    expect(code).toHaveLength(6);
    expect(RoomCodeService.isValidFormat(code)).toBe(true);
  });

  it('should normalize room codes correctly', () => {
    const code = 'abc-123';
    const normalized = RoomCodeService.normalizeRoomCode(code);
    expect(normalized).toBe('ABC123');
  });

  it('should format room codes correctly', () => {
    const code = 'ABC123';
    const formatted = RoomCodeService.formatRoomCode(code);
    expect(formatted).toBe('ABC-123');
  });
});
