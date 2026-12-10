import jwt from 'jsonwebtoken';

import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  TokenService,
} from '../../application/interfaces/TokenService.js';

export class JwtTokenService implements TokenService {
  generateAccessToken(payload: AccessTokenPayload): string {
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is missing');
    }

    return jwt.sign(payload, secret, {
      expiresIn: '15m',
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload {
    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is missing');
    }

    const decoded = jwt.verify(token, secret);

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

  generateRefreshToken(payload: RefreshTokenPayload): string {
    const secret = process.env.JWT_REFRESH_SECRET;

    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET is missing');
    }

    return jwt.sign(payload, secret, {
      expiresIn: '7d',
    });
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    const secret = process.env.JWT_REFRESH_SECRET;

    if (!secret) {
      throw new Error('JWT_REFRESH_SECRET is missing');
    }

    const decoded = jwt.verify(token, secret);

    if (typeof decoded === 'string' || typeof decoded.userId !== 'string') {
      throw new Error('Invalid refresh token payload');
    }

    return {
      userId: decoded.userId,
    };
  }
}
