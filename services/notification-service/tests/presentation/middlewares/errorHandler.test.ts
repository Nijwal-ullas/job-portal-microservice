import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

import { errorHandler } from '../../../src/presentation/middlewares/errorHandler.js';
import { NotificationError } from '../../../src/application/errors/NotificationError.js';

describe('Notification errorHandler', () => {
  let req: Request;
  let res: Response;
  let next: NextFunction;

  beforeEach(() => {
    req = {} as Request;

    res = {
      headersSent: false,
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    next = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('should return the status code for a NotificationError', () => {
    errorHandler(new NotificationError('Invalid input', 400), req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid input',
    });
  });

  it('should return 404 for a missing notification', () => {
    errorHandler(new NotificationError('Notification not found', 404), req, res, next);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('should return 500 for unexpected errors', () => {
    errorHandler(new Error('Database connection failed'), req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
    });
  });

  it('should forward errors when response headers are already sent', () => {
    Object.defineProperty(res, 'headersSent', { value: true });

    const error = new Error('Response already sent');

    errorHandler(error, req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});
