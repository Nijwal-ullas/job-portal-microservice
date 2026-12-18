import type { Request, Response, NextFunction } from 'express';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

export const authorizeRole = (...allowedRoles: UserRole[]) => {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const user = res.locals.user as { userId: string; role: UserRole } | undefined;

    if (!user || !allowedRoles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: 'You do not have permission to perform this action',
      });
      return;
    }

    next();
  };
};
