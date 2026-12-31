import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

import { authorize } from '../../src/middlewares/authorize.js';

describe('authorize middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  beforeEach(() => {
    req = {};
    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      locals: {},
    };
    next = vi.fn();
  });

  it('should allow an authorized role', () => {
    res.locals!.user = {
      userId: 'user-123',
      email: 'recruiter@example.com',
      role: 'RECRUITER',
    };

    const middleware = authorize('RECRUITER');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should allow one of multiple authorized roles', () => {
    res.locals!.user = {
      userId: 'user-123',
      email: 'admin@example.com',
      role: 'ADMIN',
    };

    const middleware = authorize('RECRUITER', 'ADMIN');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
  });

  it('should return 401 when user is not authenticated', () => {
    const middleware = authorize('ADMIN');

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Authentication is required',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 403 when user role is not authorized', () => {
    res.locals!.user = {
      userId: 'user-123',
      email: 'worker@example.com',
      role: 'WORKER',
    };

    const middleware = authorize('ADMIN');

    middleware(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'You do not have permission to access this resource',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should support multiple allowed roles', () => {
    res.locals!.user = {
      userId: 'user-123',
      email: 'worker@example.com',
      role: 'WORKER',
    };

    const middleware = authorize('WORKER', 'RECRUITER');

    middleware(req as Request, res as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});
