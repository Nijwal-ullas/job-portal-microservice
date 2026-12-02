import type { RequestHandler } from 'express';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

export const authorizeRole = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    const user = res.locals.user;

    if (!user || !allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to access this resource',
      });
      return;
    }

    next();
  };
};
