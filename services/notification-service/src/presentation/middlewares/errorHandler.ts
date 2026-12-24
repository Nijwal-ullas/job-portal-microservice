import type { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('Notification Service Error:', error);

  if (error instanceof Error) {
    if (error.message === 'Notification not found') {
      res.status(404).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (
      error.message === 'Event ID and user ID are required' ||
      error.message === 'Notification title and message are required' ||
      error.message === 'User ID is required' ||
      error.message === 'Notification ID and user ID are required'
    ) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }
  }

  res.status(500).json({
    success: false,
    message: 'Internal server error',
  });
};
