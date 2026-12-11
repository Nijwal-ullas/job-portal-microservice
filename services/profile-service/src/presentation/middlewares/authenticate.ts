import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
}

interface InternalStatusResponse {
  success: boolean;
  data?: {
    userId: string;
    role: string;
    accountStatus: 'ACTIVE' | 'SUSPENDED';
  };
}

export const authenticate: RequestHandler = async (req, res, next) => {
  let user: AccessTokenPayload;

  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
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
      res.status(401).json({
        success: false,
        message: 'Invalid access token',
      });
      return;
    }

    user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token',
    });
    return;
  }

  try {
    const authServiceUrl = process.env.AUTH_SERVICE_URL ?? 'http://localhost:4015';

    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('INTERNAL_SERVICE_SECRET is missing');
    }

    const statusResponse = await fetch(
      `${authServiceUrl.replace(/\/$/, '')}/internal/users/${encodeURIComponent(user.userId)}/status`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (statusResponse.status === 404) {
      res.status(401).json({
        success: false,
        message: 'User account not found',
      });
      return;
    }

    if (!statusResponse.ok) {
      res.status(503).json({
        success: false,
        message: 'Unable to verify account status. Please try again.',
      });
      return;
    }

    const result = (await statusResponse.json()) as InternalStatusResponse;

    if (!result.success || !result.data) {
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
