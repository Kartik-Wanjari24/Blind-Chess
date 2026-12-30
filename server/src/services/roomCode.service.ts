import { customAlphabet } from 'nanoid';

// Use alphanumeric characters, excluding similar-looking ones (0, O, 1, I, l)
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const nanoid = customAlphabet(alphabet, 6);

export class RoomCodeService {
  /**
   * Generates a secure, unique 6-character room code
   * Format: ABC-DEF (displayed with hyphen for readability)
   */
  static generateRoomCode(): string {
    return nanoid();
  }

  /**
   * Formats room code for display (adds hyphen in middle)
   * Input: ABCDEF
   * Output: ABC-DEF
   */
  static formatRoomCode(code: string): string {
    if (code.length === 6) {
      return `${code.slice(0, 3)}-${code.slice(3)}`;
    }
    return code;
  }

  /**
   * Removes formatting from room code for database lookup
   * Input: ABC-DEF or abc-def
   * Output: ABCDEF
   */
  static normalizeRoomCode(code: string): string {
    return code.replace(/[-\s]/g, '').toUpperCase();
  }

  /**
   * Validates room code format
   */
  static isValidFormat(code: string): boolean {
    const normalized = this.normalizeRoomCode(code);
    return /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/.test(normalized);
  }

  /**
   * Calculate expiry time for a new match (10 minutes from now)
   */
  static getMatchExpiry(): Date {
    return new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  }
}
