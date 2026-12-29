import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

import { createAuthenticateInternalServiceMiddleware } from '../../../src/presentation/middlewares/authenticateInternalService.js';

describe('authenticateInternalService', () => {
  const createMocks = (providedSecret?: string) => {
    const req = {
      headers: providedSecret === undefined ? {} : { 'x-internal-service-secret': providedSecret },
    } as Request;

    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    return { req, res, next };
  };

  it('should reject a request when the secret is missing', () => {
    const middleware = createAuthenticateInternalServiceMiddleware('correct-secret');
    const { req, res, next } = createMocks();

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Unauthorized internal service request',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a request when the secret is incorrect', () => {
    const middleware = createAuthenticateInternalServiceMiddleware('correct-secret');
    const { req, res, next } = createMocks('wrong-secret');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject requests when no internal secret is configured', () => {
    const middleware = createAuthenticateInternalServiceMiddleware(undefined);
    const { req, res, next } = createMocks('correct-secret');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should allow a request with the correct secret', () => {
    const middleware = createAuthenticateInternalServiceMiddleware('correct-secret');
    const { req, res, next } = createMocks('correct-secret');

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });
});
