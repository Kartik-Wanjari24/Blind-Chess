import prisma from '../config/database.js';
import { PasswordService } from './password.service.js';
import { TokenService } from './token.service.js';
import type { User } from '@prisma/client';

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  emailOrUsername: string;
  password: string;
}

export class AuthService {
  static async register(data: RegisterData): Promise<{ user: Omit<User, 'passwordHash'>; token: string }> {
    const { username, email, password } = data;

    // Validate password strength
    const validation = PasswordService.validatePasswordStrength(password);
    if (!validation.isValid) {
      throw new Error(validation.errors[0]);
    }

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() },
        ],
      },
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        throw new Error('Email already registered');
      }
      throw new Error('Username already taken');
    }

    // Hash password
    const passwordHash = await PasswordService.hash(password);

    // Generate email verification token
    const emailVerificationToken = TokenService.generateEmailVerificationToken();
    const emailVerificationExpiry = TokenService.getTokenExpiry(24); // 24 hours

    // Create user
    const user = await prisma.user.create({
      data: {
        username: username.toLowerCase(),
        email: email.toLowerCase(),
        passwordHash,
        emailVerificationToken,
        emailVerificationExpiry,
      },
    });

    // Generate access token
    const token = TokenService.generateAccessToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    // Remove passwordHash from response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }

  static async login(data: LoginData): Promise<{ user: Omit<User, 'passwordHash'>; token: string; refreshToken: string }> {
    const { emailOrUsername, password } = data;

    // Find user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: emailOrUsername.toLowerCase() },
          { username: emailOrUsername.toLowerCase() },
        ],
      },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Verify password
    const isValidPassword = await PasswordService.verify(user.passwordHash, password);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    // Generate tokens
    const token = TokenService.generateAccessToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    const refreshToken = TokenService.generateRefreshToken(user.id);

    // Remove passwordHash from response
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token, refreshToken };
  }

  static async verifyEmail(token: string): Promise<{ success: boolean }> {
    const user = await prisma.user.findFirst({
      where: {
        emailVerificationToken: token,
        emailVerificationExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      throw new Error('Invalid or expired verification token');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
      },
    });

    return { success: true };
  }

  static async requestPasswordReset(email: string): Promise<{ token: string }> {
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      // Don't reveal if email exists
      throw new Error('If the email exists, a reset link has been sent');
    }

    const passwordResetToken = TokenService.generatePasswordResetToken();
    const passwordResetExpiry = TokenService.getTokenExpiry(1); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken,
        passwordResetExpiry,
      },
    });

    return { token: passwordResetToken };
  }

  static async resetPassword(token: string, newPassword: string): Promise<{ success: boolean }> {
    const user = await prisma.user.findFirst({
      where: {
        passwordResetToken: token,
        passwordResetExpiry: {
          gt: new Date(),
        },
      },
    });

    if (!user) {
      throw new Error('Invalid or expired reset token');
    }

    // Validate password strength
    const validation = PasswordService.validatePasswordStrength(newPassword);
    if (!validation.isValid) {
      throw new Error(validation.errors[0]);
    }

    const passwordHash = await PasswordService.hash(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResetToken: null,
        passwordResetExpiry: null,
      },
    });

    return { success: true };
  }

  static async refreshAccessToken(refreshToken: string): Promise<{ token: string }> {
    const payload = TokenService.verifyRefreshToken(refreshToken);

    if (!payload) {
      throw new Error('Invalid or expired refresh token');
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    const token = TokenService.generateAccessToken({
      userId: user.id,
      username: user.username,
      email: user.email,
    });

    return { token };
  }

  static async getCurrentUser(userId: string): Promise<Omit<User, 'passwordHash'>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
}
