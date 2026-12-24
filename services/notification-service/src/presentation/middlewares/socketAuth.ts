import type { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

interface InternalStatusResponse {
  success: boolean;
  data?: {
    userId: string;
    role: string;
    accountStatus: 'ACTIVE' | 'SUSPENDED';
  };
}

export interface AuthenticatedSocketUser {
  userId: string;
  role: UserRole;
}

export const socketAuth = async (socket: Socket, next: (error?: Error) => void): Promise<void> => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, '');

    if (typeof token !== 'string' || !token) {
      return next(new Error('Authentication token is required'));
    }

    const secret = process.env.JWT_ACCESS_SECRET;

    if (!secret) {
      throw new Error('JWT_ACCESS_SECRET is not configured');
    }

    const decoded = jwt.verify(token, secret);

    if (
      typeof decoded === 'string' ||
      typeof decoded.userId !== 'string' ||
      !['WORKER', 'RECRUITER', 'ADMIN'].includes(decoded.role as string)
    ) {
      return next(new Error('Invalid access token or role'));
    }

    const user: AuthenticatedSocketUser = {
      userId: decoded.userId,
      role: decoded.role as UserRole,
    };

    const authServiceUrl = process.env.AUTH_SERVICE_URL ?? 'http://localhost:4015';

    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('INTERNAL_SERVICE_SECRET is missing');
    }

    const response = await fetch(
      `${authServiceUrl.replace(/\/$/, '')}/internal/users/${encodeURIComponent(user.userId)}/status`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      return next(new Error('User account not found'));
    }

    if (!response.ok) {
      return next(new Error('Unable to verify account status'));
    }

    const result = (await response.json()) as InternalStatusResponse;

    if (
      !result.success ||
      !result.data ||
      result.data.userId !== user.userId ||
      result.data.role !== user.role
    ) {
      return next(new Error('Unable to verify account status'));
    }

    if (result.data.accountStatus === 'SUSPENDED') {
      return next(new Error('Your account has been suspended'));
    }

    if (result.data.accountStatus !== 'ACTIVE') {
      return next(new Error('Your account is not active'));
    }

    socket.data.user = user;

    next();
  } catch {
    next(new Error('Invalid token or authentication service unavailable'));
  }
};
