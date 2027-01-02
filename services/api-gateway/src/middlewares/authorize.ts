import type { RequestHandler } from 'express';
import type { UserRole } from '../application/interfaces/AccessTokenVerifier.js';

export const authorize = (...allowedRoles: UserRole[]): RequestHandler => {
  return (_req, res, next) => {
    const user = res.locals.user;

    console.log('[Gateway Authorization]', {
      path: _req.originalUrl,
      role: user?.role,
      allowedRoles,
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Authentication is required',
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource',
      });
      return;
    }

    next();
  };
};
