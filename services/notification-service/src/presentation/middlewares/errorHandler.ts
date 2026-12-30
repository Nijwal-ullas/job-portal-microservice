import type { Request, Response, NextFunction } from 'express';
import { NotificationError } from '../../application/errors/NotificationError.js';

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Notification Service Error:', error);

  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof NotificationError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
    return;
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};
