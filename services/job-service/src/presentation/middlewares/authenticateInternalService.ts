import type { RequestHandler } from 'express';

export const authenticateInternalService: RequestHandler = (req, res, next): void => {
  const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
  const suppliedSecret = req.headers['x-internal-service-secret'];

  if (!internalSecret || typeof suppliedSecret !== 'string' || suppliedSecret !== internalSecret) {
    res.status(403).json({
      success: false,
      message: 'Internal service authorization failed',
    });
    return;
  }

  next();
};
