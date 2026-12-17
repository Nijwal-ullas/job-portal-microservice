import type { RequestHandler } from 'express';

type UserRole = 'WORKER' | 'RECRUITER' | 'ADMIN';

interface AuthenticatedUser {
  userId: string;
  email: string;
  role: UserRole;
}

export const authorizeRole = (...allowedRoles: UserRole[]): RequestHandler => {
  return (_req, res, next) => {
    const user = res.locals.user as AuthenticatedUser | undefined;

    console.log('ROLE CHECK:', {
      userRole: user?.role,
      allowedRoles,
      userId: user?.userId,
    });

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
