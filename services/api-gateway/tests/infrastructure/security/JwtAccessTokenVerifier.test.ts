import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';

import { JwtAccessTokenVerifier } from '../../../src/infrastructure/security/JwtAccessTokenVerifier.js';

describe('JwtAccessTokenVerifier', () => {
  const secret = 'test-jwt-secret';

  const validPayload = {
    userId: 'user-123',
    email: 'user@example.com',
    role: 'WORKER',
  };

  const createVerifier = () => new JwtAccessTokenVerifier(secret);

  it('should verify a valid access token', () => {
    const token = jwt.sign(validPayload, secret);

    expect(createVerifier().verify(token)).toEqual(validPayload);
  });

  it('should reject an invalid token', () => {
    expect(() => createVerifier().verify('invalid-token')).toThrow();
  });

  it('should reject an expired token', () => {
    const token = jwt.sign(validPayload, secret, {
      expiresIn: -1,
    });

    expect(() => createVerifier().verify(token)).toThrow();
  });

  it('should reject a token signed with another secret', () => {
    const token = jwt.sign(validPayload, 'another-secret');

    expect(() => createVerifier().verify(token)).toThrow();
  });

  it('should reject a token with a missing userId', () => {
    const token = jwt.sign(
      {
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret
    );

    expect(() => createVerifier().verify(token)).toThrow('Invalid access token payload');
  });

  it('should reject a token with a missing email', () => {
    const token = jwt.sign(
      {
        userId: 'user-123',
        role: 'WORKER',
      },
      secret
    );

    expect(() => createVerifier().verify(token)).toThrow('Invalid access token payload');
  });

  it('should reject a token with a missing role', () => {
    const token = jwt.sign(
      {
        userId: 'user-123',
        email: 'user@example.com',
      },
      secret
    );

    expect(() => createVerifier().verify(token)).toThrow('Invalid access token payload');
  });

  it('should reject incorrectly typed user fields', () => {
    const token = jwt.sign(
      {
        userId: 123,
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret
    );

    expect(() => createVerifier().verify(token)).toThrow('Invalid access token payload');
  });

  it('should reject a string payload', () => {
    const token = jwt.sign('invalid-payload', secret);

    expect(() => createVerifier().verify(token)).toThrow('Invalid access token payload');
  });

  it('should reject an empty secret', () => {
    expect(() => new JwtAccessTokenVerifier('')).toThrow('JWT_ACCESS_SECRET is missing');
  });
});
