import type { RequestHandler } from 'express';

interface RecruiterApprovalResponse {
  success: boolean;
  data?: {
    userId: string;
    approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  };
}

export const requireApprovedRecruiter: RequestHandler = async (_req, res, next) => {
  try {
    const userId = res.locals.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Authenticated recruiter not found',
      });
      return;
    }

    const profileServiceUrl = process.env.PROFILE_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!profileServiceUrl || !internalSecret) {
      res.status(503).json({
        success: false,
        message: 'Recruiter approval verification is not configured',
      });
      return;
    }

    const response = await fetch(
      `${profileServiceUrl.replace(/\/$/, '')}/internal/recruiters/${encodeURIComponent(userId)}/approval-status`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      res.status(403).json({
        success: false,
        message: 'Please create your recruiter profile before creating jobs.',
      });
      return;
    }

    if (!response.ok) {
      res.status(503).json({
        success: false,
        message: 'Unable to verify recruiter approval. Please try again.',
      });
      return;
    }

    const result = (await response.json()) as RecruiterApprovalResponse;

    if (!result.success || !result.data) {
      res.status(503).json({
        success: false,
        message: 'Unable to verify recruiter approval.',
      });
      return;
    }

    if (result.data.approvalStatus !== 'APPROVED') {
      res.status(403).json({
        success: false,
        message:
          result.data.approvalStatus === 'REJECTED'
            ? 'Your recruiter profile has been rejected. Contact the administrator.'
            : 'Your recruiter profile is pending admin approval. You cannot manage jobs yet.',
        approvalStatus: result.data.approvalStatus,
      });
      return;
    }

    next();
  } catch {
    res.status(503).json({
      success: false,
      message: 'Profile Service is unavailable. Please try again.',
    });
  }
};
