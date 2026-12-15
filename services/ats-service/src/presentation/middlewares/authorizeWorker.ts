import type { Request, Response, NextFunction } from 'express';

export const authorizeWorker = (_req: Request, res: Response, next: NextFunction): void => {
  const user = res.locals.user as { userId: string; role: string } | undefined;

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
    return;
  }

  if (user.role !== 'WORKER') {
    res.status(403).json({
      success: false,
      message: 'Only workers can access resume ATS features',
    });
    return;
  }

  next();
};
