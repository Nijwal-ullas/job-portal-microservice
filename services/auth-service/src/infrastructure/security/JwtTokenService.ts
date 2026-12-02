import jwt from 'jsonwebtoken';
import type {
  AccessTokenPayload,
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
      throw new Error('Invalid token payload');
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  }
}
