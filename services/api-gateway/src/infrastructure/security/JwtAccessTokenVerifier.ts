import jwt from 'jsonwebtoken';

import type {
  AccessTokenPayload,
  AccessTokenVerifier,
} from '../../application/interfaces/AccessTokenVerifier.js';

export class JwtAccessTokenVerifier implements AccessTokenVerifier {
  constructor(private readonly secret: string) {
    if (!secret.trim()) {
      throw new Error('JWT_ACCESS_SECRET is missing');
    }
  }

  verify(token: string): AccessTokenPayload {
    const decoded = jwt.verify(token, this.secret);

    if (
      typeof decoded === 'string' ||
      typeof decoded.userId !== 'string' ||
      typeof decoded.email !== 'string' ||
      typeof decoded.role !== 'string'
    ) {
      throw new Error('Invalid access token payload');
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  }
}
