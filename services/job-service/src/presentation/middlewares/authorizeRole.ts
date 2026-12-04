import type { Request, Response, NextFunction } from 'express';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

export const authorizeRole = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const user = res.locals.user;

    if (!user || !allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You are not authorized to perform this action',
      });
      return;
    }

    next();
  };
};
