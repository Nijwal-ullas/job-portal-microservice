import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { authenticate } from '../../src/middlewares/authenticate.js';

describe('authenticate middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;

  const secret = 'test-jwt-secret';

  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_ACCESS_SECRET = secret;

    req = {
      headers: {},
    };

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      locals: {},
    };

    next = vi.fn();
  });

  it('should return 401 when authorization header is missing', () => {
    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Access token is required',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when authorization header does not use Bearer', () => {
    req.headers = {
      authorization: 'Basic some-token',
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Access token is required',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should authenticate a valid access token', () => {
    const payload = {
      userId: 'user-123',
      email: 'user@example.com',
      role: 'WORKER',
    };

    const token = jwt.sign(payload, secret);

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.locals?.user).toEqual(payload);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 401 when the token is invalid', () => {
    req.headers = {
      authorization: 'Bearer invalid-token',
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when the token is expired', () => {
    const token = jwt.sign(
      {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret,
      { expiresIn: -1 }
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when JWT secret is missing', () => {
    delete process.env.JWT_ACCESS_SECRET;

    const token = jwt.sign(
      {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a token with a missing userId', () => {
    const token = jwt.sign(
      {
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a token with a missing email', () => {
    const token = jwt.sign(
      {
        userId: 'user-123',
        role: 'WORKER',
      },
      secret
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a token with a missing role', () => {
    const token = jwt.sign(
      {
        userId: 'user-123',
        email: 'user@example.com',
      },
      secret
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a token whose payload is a string', () => {
    const token = jwt.sign('invalid-payload', secret);

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a token with incorrectly typed user fields', () => {
    const token = jwt.sign(
      {
        userId: 123,
        email: 'user@example.com',
        role: 'WORKER',
      },
      secret
    );

    req.headers = {
      authorization: `Bearer ${token}`,
    };

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid access token',
    });
    expect(next).not.toHaveBeenCalled();
  });
});
