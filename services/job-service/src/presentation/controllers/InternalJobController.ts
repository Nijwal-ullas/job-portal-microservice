import type { Request, Response } from 'express';

import type { GetJobById } from '../../application/use-cases/GetJobById.js';

export class InternalJobController {
  constructor(private readonly getJobById: GetJobById) {}

  getDetails = async (req: Request, res: Response): Promise<void> => {
    const jobId = req.params.jobId;

    if (typeof jobId !== 'string' || !jobId.trim()) {
      res.status(400).json({
        success: false,
        message: 'Valid job ID is required',
      });
      return;
    }

    try {
      const job = await this.getJobById.execute(jobId);

      res.status(200).json({
        success: true,
        data: {
          id: job.id,
          title: job.title,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'Job not found') {
        res.status(404).json({
          success: false,
          message: 'Job not found',
        });
        return;
      }

      console.error('Internal job details retrieval error:', error);

      res.status(500).json({
        success: false,
        message: 'Unable to retrieve job details',
      });
    }
  };
}
