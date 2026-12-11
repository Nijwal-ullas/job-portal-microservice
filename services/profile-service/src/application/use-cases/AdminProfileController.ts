import type { Request, Response } from 'express';

import type { GetAllRecruiterProfiles } from '../../application/use-cases/GetAllRecruiterProfiles.js';
import type { UpdateRecruiterApprovalStatus } from '../../application/use-cases/UpdateRecruiterApprovalStatus.js';

import type { RecruiterApprovalStatus } from '../../domain/entities/RecruiterProfile.js';

export class AdminProfileController {
  constructor(
    private readonly getAllRecruiterProfiles: GetAllRecruiterProfiles,
    private readonly updateRecruiterApprovalStatus: UpdateRecruiterApprovalStatus
  ) {}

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

  updateRecruiterApproval = async (req: Request, res: Response): Promise<void> => {
    try {
      const profileId = String(req.params.id);

      const { approvalStatus } = req.body as {
        approvalStatus: RecruiterApprovalStatus;
      };

      if (!['PENDING', 'APPROVED', 'REJECTED'].includes(approvalStatus)) {
        res.status(400).json({
          success: false,
          message: 'Invalid approval status',
        });
        return;
      }

      const profile = await this.updateRecruiterApprovalStatus.execute({
        profileId,
        approvalStatus,
      });

      res.status(200).json({
        success: true,
        message: `Recruiter ${approvalStatus.toLowerCase()} successfully`,
        data: profile,
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };
}
