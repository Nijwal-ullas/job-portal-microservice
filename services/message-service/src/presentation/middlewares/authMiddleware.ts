import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface JwtPayload {
  userId: string;
  role: 'WORKER' | 'RECRUITER' | 'ADMIN';
}

interface InternalStatusResponse {
  success: boolean;
  data?: {
    userId: string;
    role: string;
    accountStatus: 'ACTIVE' | 'SUSPENDED';
  };
}

export const authenticate = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  let user: JwtPayload;

  try {
    const authHeader = _req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Authentication token is required',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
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
      res.status(401).json({
        success: false,
        message: 'Invalid access token',
      });
      return;
    }

    user = {
      userId: decoded.userId,
      role: decoded.role as JwtPayload['role'],
    };
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
    return;
  }

  try {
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
      res.status(401).json({
        success: false,
        message: 'User account not found',
      });
      return;
    }

    if (!response.ok) {
      res.status(503).json({
        success: false,
        message: 'Unable to verify account status. Please try again.',
      });
      return;
    }

    const result = (await response.json()) as InternalStatusResponse;

    if (
      !result.success ||
      !result.data ||
      result.data.userId !== user.userId ||
      result.data.role !== user.role
    ) {
      res.status(503).json({
        success: false,
        message: 'Unable to verify account status',
      });
      return;
    }

    if (result.data.accountStatus === 'SUSPENDED') {
      res.status(403).json({
        success: false,
        message: 'Your account has been suspended. Please contact the administrator.',
      });
      return;
    }

    if (result.data.accountStatus !== 'ACTIVE') {
      res.status(503).json({
        success: false,
        message: 'Unable to verify account status',
      });
      return;
    }

    res.locals.user = user;
    next();
  } catch {
    res.status(503).json({
      success: false,
      message: 'Auth Service is unavailable. Please try again.',
    });
  }
};
