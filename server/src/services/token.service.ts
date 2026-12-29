import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';

export interface TokenPayload {
  userId: string;
  username: string;
  email: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenId: string;
}

export class TokenService {
  private static ACCESS_TOKEN_SECRET = process.env.JWT_ACCESS_SECRET || 'access-secret-key-change-in-production';
  private static REFRESH_TOKEN_SECRET = process.env.JWT_REFRESH_SECRET || 'refresh-secret-key-change-in-production';
  private static ACCESS_TOKEN_EXPIRY = '15m';
  private static REFRESH_TOKEN_EXPIRY = '7d';

  static generateAccessToken(payload: TokenPayload): string {
    return jwt.sign(payload, this.ACCESS_TOKEN_SECRET, {
      expiresIn: this.ACCESS_TOKEN_EXPIRY,
    } as jwt.SignOptions);
  }

  static generateRefreshToken(userId: string): string {
    const payload: RefreshTokenPayload = {
      userId,
      tokenId: nanoid(),
    };

    return jwt.sign(payload, this.REFRESH_TOKEN_SECRET, {
      expiresIn: this.REFRESH_TOKEN_EXPIRY,
    } as jwt.SignOptions);
  }

  static verifyAccessToken(token: string): TokenPayload | null {
    try {
      return jwt.verify(token, this.ACCESS_TOKEN_SECRET) as TokenPayload;
    } catch (error) {
      return null;
    }
  }

  static verifyRefreshToken(token: string): RefreshTokenPayload | null {
    try {
      return jwt.verify(token, this.REFRESH_TOKEN_SECRET) as RefreshTokenPayload;
    } catch (error) {
      return null;
    }
  }

  static generateEmailVerificationToken(): string {
    return nanoid(32);
  }

  static generatePasswordResetToken(): string {
    return nanoid(32);
  }

  static getTokenExpiry(hours: number): Date {
    return new Date(Date.now() + hours * 60 * 60 * 1000);
  }
}
