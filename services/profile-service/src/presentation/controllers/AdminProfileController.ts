import type { Request, Response } from 'express';
import type { GetAllRecruiterProfiles } from '../../application/use-cases/GetAllRecruiterProfiles.js';

export class AdminProfileController {
  constructor(private readonly getAllRecruiterProfiles: GetAllRecruiterProfiles) {}

  getAllRecruiters = async (_req: Request, res: Response): Promise<void> => {
    try {
      const profiles = await this.getAllRecruiterProfiles.execute();

      res.status(200).json({
        success: true,
        message: 'Recruiter profiles retrieved successfully',
        data: profiles,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };
}
