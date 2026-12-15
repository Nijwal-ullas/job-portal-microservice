import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import type { CalculateJobMatch } from '../../application/use-cases/CalculateJobMatch.js';

export class JobMatchController {
  constructor(private readonly calculateJobMatch: CalculateJobMatch) {}

  calculate = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };
      const jobId = req.params.jobId;

      if (typeof jobId !== 'string' || !mongoose.isValidObjectId(jobId)) {
        res.status(400).json({
          success: false,
          message: 'Invalid job ID',
        });
        return;
      }

      const authorization = req.headers.authorization;

      if (!authorization) {
        res.status(401).json({
          success: false,
          message: 'Access token is required',
        });
        return;
      }

      const result = await this.calculateJobMatch.execute(user.userId, jobId, authorization);

      res.status(200).json({
        success: true,
        message: 'Job match calculated successfully',
        data: result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to calculate job match';

      const status =
        message === 'Job not found' || message === 'Job is not currently available'
          ? 404
          : message === 'Please upload your resume before checking job match'
            ? 400
            : 500;

      res.status(status).json({
        success: false,
        message,
      });
    }
  };

  getSaved = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = res.locals.user as { userId: string };
      const authorization = req.headers.authorization;

      if (!authorization) {
        res.status(401).json({
          success: false,
          message: 'Access token is required',
        });
        return;
      }

      const matches = await this.calculateJobMatch.getSavedMatches(user.userId, authorization);

      res.status(200).json({
        success: true,
        data: matches.map((match) => ({
          jobId: match.jobId,
          resumeId: match.resumeId,
          analysis: match.analysis,
          createdAt: match.createdAt,
        })),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unable to retrieve saved job matches',
      });
    }
  };
}
