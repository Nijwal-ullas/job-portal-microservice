import type { Request, Response, NextFunction } from 'express';

export const verifyGateway = (req: Request, res: Response, next: NextFunction): void => {
  const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
  const providedSecret = req.headers['x-internal-service-secret'];

  if (!internalSecret) {
    res.status(500).json({
      success: false,
      message: 'Internal service authentication is not configured',
    });
    return;
  }

  if (typeof providedSecret !== 'string' || providedSecret !== internalSecret) {
    res.status(401).json({
      success: false,
      message: 'Unauthorized service request',
    });
    return;
  }

  next();
};
