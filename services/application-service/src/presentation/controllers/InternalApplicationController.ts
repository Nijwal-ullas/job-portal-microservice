import type { Request, Response } from 'express';

import { ApplicationError } from '../../application/errors/ApplicationError.js';
import type { VerifyInterviewApplicationAccess } from '../../application/use-cases/VerifyInterviewApplicationAccess.js';
import type { VerifyAtsApplicationAccess } from '../../application/use-cases/VerifyAtsApplicationAccess.js';
import type { VerifyRecruiterWorkerAccess } from '../../application/use-cases/VerifyRecruiterWorkerAccess.js';
import type { VerifyMessageApplicationAccess } from '../../application/use-cases/VerifyMessageApplicationAccess.js';

export class InternalApplicationController {
  constructor(
    private readonly verifyInterviewApplicationAccess: VerifyInterviewApplicationAccess,
    private readonly verifyAtsApplicationAccess: VerifyAtsApplicationAccess,
    private readonly verifyRecruiterWorkerAccessUseCase: VerifyRecruiterWorkerAccess,
    private readonly verifyMessageApplicationAccess: VerifyMessageApplicationAccess
  ) {}

  verifyInterviewAccess = async (req: Request, res: Response): Promise<void> => {
    const applicationId = req.params.applicationId;
    const { workerId } = req.body as { workerId?: unknown };

    if (
      typeof applicationId !== 'string' ||
      typeof workerId !== 'string' ||
      !applicationId.trim() ||
      !workerId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: 'Application ID and worker ID are required',
      });
      return;
    }

    try {
      const application = await this.verifyInterviewApplicationAccess.execute({
        applicationId,
        workerId,
      });

      res.status(200).json({
        success: true,
        data: {
          authorized: true,
          applicationId: application.id,
          workerId: application.workerId,
          jobId: application.jobId,
          recruiterId: application.recruiterId,
          applicationStatus: application.status,
        },
      });
    } catch (error) {
      this.handleError(
        res,
        error,
        'Interview application verification error:',
        'Unable to verify interview application'
      );
    }
  };

  verifyAtsAccess = async (req: Request, res: Response): Promise<void> => {
    const applicationId = req.params.applicationId;
    const { recruiterId, atsResumeId } = req.body as {
      recruiterId?: unknown;
      atsResumeId?: unknown;
    };

    if (
      typeof applicationId !== 'string' ||
      typeof recruiterId !== 'string' ||
      typeof atsResumeId !== 'string' ||
      !applicationId.trim() ||
      !recruiterId.trim() ||
      !atsResumeId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: 'Application ID, recruiter ID and ATS resume ID are required',
      });
      return;
    }

    try {
      const application = await this.verifyAtsApplicationAccess.execute({
        applicationId,
        recruiterId,
        atsResumeId,
      });

      res.status(200).json({
        success: true,
        data: {
          authorized: true,
          workerId: application.workerId,
        },
      });
    } catch (error) {
      this.handleError(res, error, 'ATS access verification error:', 'Unable to verify ATS access');
    }
  };

  verifyRecruiterWorkerAccess = async (req: Request, res: Response): Promise<void> => {
    const { recruiterId, workerId } = req.params;

    if (
      typeof recruiterId !== 'string' ||
      typeof workerId !== 'string' ||
      !recruiterId.trim() ||
      !workerId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: 'Recruiter ID and worker ID are required',
      });
      return;
    }

    try {
      await this.verifyRecruiterWorkerAccessUseCase.execute({
        recruiterId,
        workerId,
      });

      res.status(200).json({
        success: true,
        data: {
          authorized: true,
        },
      });
    } catch (error) {
      this.handleError(
        res,
        error,
        'Worker profile access verification error:',
        'Unable to verify worker profile access'
      );
    }
  };

  verifyMessageAccess = async (req: Request, res: Response): Promise<void> => {
    const applicationId = req.params.applicationId;
    const { userId } = req.body as { userId?: unknown };

    if (
      typeof applicationId !== 'string' ||
      typeof userId !== 'string' ||
      !applicationId.trim() ||
      !userId.trim()
    ) {
      res.status(400).json({
        success: false,
        message: 'Application ID and user ID are required',
      });
      return;
    }

    try {
      const application = await this.verifyMessageApplicationAccess.execute({
        applicationId,
        userId,
      });

      res.status(200).json({
        success: true,
        data: {
          authorized: true,
          applicationId: application.id,
          jobId: application.jobId,
          workerId: application.workerId,
          recruiterId: application.recruiterId,
          applicationStatus: application.status,
        },
      });
    } catch (error) {
      this.handleError(
        res,
        error,
        'Message application access verification error:',
        'Unable to verify message application access'
      );
    }
  };

  private handleError(
    res: Response,
    error: unknown,
    context: string,
    fallbackMessage: string
  ): void {
    console.error(context, error);

    if (error instanceof ApplicationError) {
      res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: fallbackMessage,
    });
  }
}
