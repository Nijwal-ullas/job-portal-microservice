import type { Request, Response, NextFunction } from 'express';

import type { CreateJob } from '../../application/use-cases/CreateJob.js';
import type { GetJobById } from '../../application/use-cases/GetJobById.js';
import type { GetAllJobs } from '../../application/use-cases/GetAllJobs.js';
import type { GetRecruiterJobs } from '../../application/use-cases/GetRecruiterJobs.js';
import type { UpdateJob } from '../../application/use-cases/UpdateJob.js';
import type { ChangeJobStatus } from '../../application/use-cases/ChangeJobStatus.js';
import type { DeleteJob } from '../../application/use-cases/DeleteJob.js';

export class JobController {
  constructor(
    private readonly createJob: CreateJob,
    private readonly getJobById: GetJobById,
    private readonly getAllJobs: GetAllJobs,
    private readonly getRecruiterJobs: GetRecruiterJobs,
    private readonly updateJob: UpdateJob,
    private readonly changeJobStatus: ChangeJobStatus,
    private readonly deleteJob: DeleteJob
  ) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const recruiterId = res.locals.user.userId;

      const job = await this.createJob.execute({
        ...req.body,
        recruiterId,
      });

      res.status(201).json({
        success: true,
        message: 'Job created successfully',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const jobs = await this.getAllJobs.execute();

      res.status(200).json({
        success: true,
        data: jobs,
      });
    } catch (error) {
      next(error);
    }
  };

  getById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const jobId = req.params.id;

      if (typeof jobId !== 'string') {
        res.status(400).json({
          success: false,
          message: 'Invalid job ID',
        });
        return;
      }

      const job = await this.getJobById.execute(jobId);

      res.status(200).json({
        success: true,
        data: job,
      });
    } catch (error) {
      next(error);
    }
  };

  getMyJobs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const recruiterId = res.locals.user.userId;

      const jobs = await this.getRecruiterJobs.execute(recruiterId);

      res.status(200).json({
        success: true,
        data: jobs,
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

      const job = await this.updateJob.execute({
        ...req.body,
        id: jobId,
        recruiterId,
      });

      res.status(200).json({
        success: true,
        message: 'Job updated successfully',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  };

  changeStatus = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

      const job = await this.changeJobStatus.execute({
        jobId,
        recruiterId,
        status: req.body.status,
      });

      res.status(200).json({
        success: true,
        message: 'Job status updated successfully',
        data: job,
      });
    } catch (error) {
      next(error);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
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

      await this.deleteJob.execute({
        jobId,
        recruiterId,
      });

      res.status(200).json({
        success: true,
        message: 'Job deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  };
}
