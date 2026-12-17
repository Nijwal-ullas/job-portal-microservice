import type { Request, Response, NextFunction } from 'express';

export const authorizeRecruiter = (_req: Request, res: Response, next: NextFunction): void => {
  const user = res.locals.user as { userId: string; role: string } | undefined;

  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Authentication required',
    });
    return;
  }

  if (user.role !== 'RECRUITER') {
    res.status(403).json({
      success: false,
      message: 'Only recruiters can access applicant job-match results',
    });
    return;
  }

  next();
};
