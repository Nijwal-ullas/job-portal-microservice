import type { Request, Response, NextFunction } from 'express';
import { MessageError } from '../../application/errors/MessageError.js';

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Message Service Error:', error);

  if (error instanceof MessageError) {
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
