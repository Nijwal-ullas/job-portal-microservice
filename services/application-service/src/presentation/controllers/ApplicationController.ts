import type { Request, Response, NextFunction } from 'express';

import type { ApplyForJob } from '../../application/use-cases/ApplyForJob.js';
import type { GetWorkerApplications } from '../../application/use-cases/GetWorkerApplications.js';
import type { GetRecruiterApplications } from '../../application/use-cases/GetRecruiterApplications.js';
import type { GetJobApplications } from '../../application/use-cases/GetJobApplications.js';
import type { ChangeApplicationStatus } from '../../application/use-cases/ChangeApplicationStatus.js';
import type { WithdrawApplication } from '../../application/use-cases/WithdrawApplication.js';
import type { GetApplicationById } from '../../application/use-cases/GetApplicationById.js';
import type { GetAllApplicationsForAdmin } from '../../application/use-cases/GetAllApplicationsForAdmin.js';

export class ApplicationController {
  constructor(
    private readonly applyForJob: ApplyForJob,
    private readonly getWorkerApplications: GetWorkerApplications,
    private readonly getRecruiterApplicationsUseCase: GetRecruiterApplications,
    private readonly getJobApplicationsUseCase: GetJobApplications,
    private readonly changeApplicationStatus: ChangeApplicationStatus,
    private readonly withdrawApplication: WithdrawApplication,
    private readonly getApplicationById: GetApplicationById,
    private readonly getAllApplicationsForAdmin: GetAllApplicationsForAdmin
  ) {}

  apply = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workerId = res.locals.user.userId;
      const authorization = req.headers.authorization;

      if (!authorization) {
        res.status(401).json({
          success: false,
          message: 'Authentication token is required',
        });
        return;
      }

      const application = await this.applyForJob.execute({
        jobId: req.body.jobId,
        workerId,
        accessToken: authorization,
        coverLetter: req.body.coverLetter,
      });

      res.status(201).json({
        success: true,
        message: 'Application submitted successfully',
        data: application,
      });
    } catch (error) {
      next(error);
    }
  };

  getMyApplications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workerId = res.locals.user.userId;

      const applications = await this.getWorkerApplications.execute(workerId);

      res.status(200).json({
        success: true,
        data: applications,
      });
    } catch (error) {
      next(error);
    }
  };

  getRecruiterApplications = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const recruiterId = res.locals.user.userId;

      const applications = await this.getRecruiterApplicationsUseCase.execute(recruiterId);

      res.status(200).json({
        success: true,
        data: applications,
      });
    } catch (error) {
      next(error);
    }
  };

  getJobApplications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const recruiterId = res.locals.user.userId;
      const jobId = req.params.id;

      if (typeof jobId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Invalid job ID',
        });
        return;
      }

      const applications = await this.getJobApplicationsUseCase.execute(jobId, recruiterId);

      res.status(200).json({
        success: true,
        data: applications,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const applicationId = req.params.id;

      if (typeof applicationId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Invalid application ID',
        });
        return;
      }

      const application = await this.getApplicationById.execute(applicationId);

      const userId = res.locals.user.userId;
      const role = res.locals.user.role;

      if (
        (role === 'WORKER' && application.workerId !== userId) ||
        (role === 'RECRUITER' && application.recruiterId !== userId)
      ) {
        res.status(403).json({
          success: false,
          message: 'You are not authorized to view this application',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: application,
      });
    } catch (error) {
      next(error);
    }
  };

  changeStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const recruiterId = res.locals.user.userId;
      const applicationId = req.params.id;

      if (typeof applicationId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Invalid application ID',
        });
        return;
      }

      const application = await this.changeApplicationStatus.execute({
        applicationId,
        recruiterId,
        status: req.body.status,
      });

      res.status(200).json({
        success: true,
        message: 'Application status updated successfully',
        data: application,
      });
    } catch (error) {
      next(error);
    }
  };

  withdraw = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const workerId = res.locals.user.userId;
      const applicationId = req.params.id;

      if (typeof applicationId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Invalid application ID',
        });
        return;
      }

      const application = await this.withdrawApplication.execute({
        applicationId,
        workerId,
      });

      res.status(200).json({
        success: true,
        message: 'Application withdrawn successfully',
        data: application,
      });
    } catch (error) {
      next(error);
    }
  };

  getWorkerApplicationsByAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const workerId = Array.isArray(req.params.workerId)
        ? req.params.workerId[0]
        : req.params.workerId;

      if (!workerId) {
        res.status(400).json({
          success: false,
          message: 'Worker ID is required',
        });
        return;
      }

      const applications = await this.getWorkerApplications.execute(workerId);

      res.status(200).json({
        success: true,
        message: 'Worker applications retrieved successfully',
        data: applications,
      });
    } catch (error) {
      next(error);
    }
  };

  getAllApplicationsByAdmin = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const applications = await this.getAllApplicationsForAdmin.execute();

      res.status(200).json({
        success: true,
        message: 'All applications retrieved successfully',
        data: applications,
      });
    } catch (error) {
      next(error);
    }
  };
}
