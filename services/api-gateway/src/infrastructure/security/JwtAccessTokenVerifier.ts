import jwt from 'jsonwebtoken';

import {
  USER_ROLES,
  type AccessTokenPayload,
  type AccessTokenVerifier,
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
      !decoded.userId.trim() ||
      typeof decoded.email !== 'string' ||
      !decoded.email.trim() ||
      typeof decoded.role !== 'string' ||
      !USER_ROLES.includes(decoded.role as (typeof USER_ROLES)[number])
    ) {
      throw new Error('Invalid access token payload');
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role as AccessTokenPayload['role'],
    };
  }
}
