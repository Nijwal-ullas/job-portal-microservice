import type { RequestHandler } from 'express';
import type { AccessTokenVerifier } from '../../application/interfaces/AccessTokenVerifier.js';

export const createAuthenticateMiddleware = (tokenService: AccessTokenVerifier): RequestHandler => {
  return (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          success: false,
          message: 'Access token is required',
        });
        return;
      }

      const token = authHeader.split(' ')[1];

      const user = tokenService.verifyAccessToken(token);

      res.locals.user = user;

      next();
    } catch {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired access token',
      });
    }
  };
};
