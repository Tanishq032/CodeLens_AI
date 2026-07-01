import { describe, it, expect } from 'vitest';
import { AuthenticationError, AuthorizationError, NotFoundError, ValidationError } from './errors.js';

describe('AppErrors', () => {
  it('should correctly set the UNAUTHENTICATED code for AuthenticationError', () => {
    const error = new AuthenticationError();
    expect(error.statusCode).toBe(401);
    expect(error.code).toBe('UNAUTHENTICATED');
    expect(error.message).toBe('Authentication required');
  });

  it('should correctly set the FORBIDDEN code for AuthorizationError', () => {
    const error = new AuthorizationError();
    expect(error.statusCode).toBe(403);
    expect(error.code).toBe('FORBIDDEN');
  });

  it('should correctly set NOT_FOUND code for NotFoundError', () => {
    const error = new NotFoundError('User', '123');
    expect(error.statusCode).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
    expect(error.message).toBe("User with ID '123' not found");
  });

  it('should correctly set VALIDATION_ERROR code for ValidationError', () => {
    const error = new ValidationError('Invalid input', { email: 'bad email' });
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fields.email).toBe('bad email');
  });
});
