import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';

interface AccessTokenPayload {
  userId: string;
  email: string;
  role: string;
}

export const authenticate: RequestHandler = (req, res, next) => {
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

    const user: AccessTokenPayload = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    res.locals.user = user;

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired access token',
    });
  }
};
