import type { RequestHandler } from 'express';

export const createAuthenticateInternalServiceMiddleware = (
  internalSecret: string | undefined
): RequestHandler => {
  return (req, res, next) => {
    const providedSecret = req.headers['x-internal-service-secret'];

    if (
      !internalSecret ||
      typeof providedSecret !== 'string' ||
      providedSecret !== internalSecret
    ) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized internal service request',
      });
      return;
    }

    next();
  };
};
