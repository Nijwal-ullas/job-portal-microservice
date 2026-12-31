import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

import { createAuthenticate } from '../../src/middlewares/authenticate.js';
import type { AccessTokenVerifier } from '../../src/application/interfaces/AccessTokenVerifier.js';

describe('authenticate middleware', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let tokenVerifier: {
    verify: ReturnType<typeof vi.fn>;
  };

  const payload = {
    userId: 'user-123',
    email: 'user@example.com',
    role: 'WORKER',
  };

  beforeEach(() => {
    vi.clearAllMocks();

    req = {
      headers: {},
    };

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      locals: {},
    };

    next = vi.fn();

    tokenVerifier = {
      verify: vi.fn().mockReturnValue(payload),
    };
  });

  it('should authenticate a valid access token', () => {
    req.headers = {
      authorization: 'Bearer valid-token',
    };

    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(tokenVerifier.verify).toHaveBeenCalledWith('valid-token');
    expect(res.locals?.user).toEqual(payload);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should return 401 when authorization header is missing', () => {
    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Access token is required',
    });
    expect(tokenVerifier.verify).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when authorization header does not use Bearer', () => {
    req.headers = {
      authorization: 'Basic some-token',
    };

    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Access token is required',
    });
    expect(tokenVerifier.verify).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when the Bearer token is empty', () => {
    req.headers = {
      authorization: 'Bearer ',
    };

    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Access token is required',
    });
    expect(tokenVerifier.verify).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 when token verification fails', () => {
    tokenVerifier.verify.mockImplementation(() => {
      throw new Error('Invalid token');
    });

    req.headers = {
      authorization: 'Bearer invalid-token',
    };

    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(tokenVerifier.verify).toHaveBeenCalledWith('invalid-token');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid or expired access token',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should trim whitespace around the Bearer token', () => {
    req.headers = {
      authorization: 'Bearer   valid-token  ',
    };

    const authenticate = createAuthenticate(tokenVerifier as unknown as AccessTokenVerifier);

    authenticate(req as Request, res as Response, next);

    expect(tokenVerifier.verify).toHaveBeenCalledWith('valid-token');
    expect(next).toHaveBeenCalledTimes(1);
  });
});
