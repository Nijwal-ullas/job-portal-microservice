import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';

import { authenticateInternalService } from '../../../src/presentation/middlewares/authenticateInternalService.js';

describe('authenticateInternalService', () => {
  const originalSecret = process.env.INTERNAL_SERVICE_SECRET;

  let req: Request;
  let res: Response;
  let next: NextFunction;

  beforeEach(() => {
    process.env.INTERNAL_SERVICE_SECRET = 'test-internal-secret';

    req = {
      headers: {
        'x-internal-service-secret': 'test-internal-secret',
      },
    } as unknown as Request;

    res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;

    next = vi.fn();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.INTERNAL_SERVICE_SECRET;
    } else {
      process.env.INTERNAL_SERVICE_SECRET = originalSecret;
    }
  });

  it('should call next when the internal secret is valid', () => {
    authenticateInternalService(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it('should reject an incorrect internal secret', () => {
    req.headers['x-internal-service-secret'] = 'wrong-secret';

    authenticateInternalService(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal service authorization failed',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject a missing internal secret header', () => {
    delete req.headers['x-internal-service-secret'];

    authenticateInternalService(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('should reject requests when the server secret is not configured', () => {
    delete process.env.INTERNAL_SERVICE_SECRET;

    authenticateInternalService(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
