import { describe, it, expect } from 'vitest';
import { AppError, errorHandler } from '../middleware/errorHandler.js';

describe('Error Handler', () => {
  it('should handle AppError correctly', () => {
    const error = new AppError(400, 'Test error');
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe('Test error');
    expect(error.isOperational).toBe(true);
  });

  it('should pass basic test', () => {
    expect(typeof errorHandler).toBe('function');
  });
});
