import type { Request, Response } from 'express';

import type { GetAllRecruiterProfiles } from '../../application/use-cases/GetAllRecruiterProfiles.js';
import type { UpdateRecruiterApprovalStatus } from '../../application/use-cases/UpdateRecruiterApprovalStatus.js';
import type { GetWorkerProfile } from '../../application/use-cases/GetWorkerProfile.js';

import type {
  RecruiterApprovalStatus,
  RecruiterProfile,
} from '../../domain/entities/RecruiterProfile.js';

const toRecruiterResponse = (profile: RecruiterProfile) => ({
  id: profile.id,
  userId: profile.userId,
  companyName: profile.companyName,
  recruiterName: profile.recruiterName,
  companyEmail: profile.companyEmail,
  phone: profile.phone,
  website: profile.website,
  industry: profile.industry,
  description: profile.description,
  location: profile.location,
  approvalStatus: profile.approvalStatus,
});

export class AdminProfileController {
  constructor(
    private readonly getAllRecruiterProfiles: GetAllRecruiterProfiles,
    private readonly updateRecruiterApprovalStatus: UpdateRecruiterApprovalStatus,
    private readonly getWorkerProfile: GetWorkerProfile
  ) {}

  getAllRecruiters = async (_req: Request, res: Response): Promise<void> => {
    try {
      const profiles = await this.getAllRecruiterProfiles.execute();

      res.status(200).json({
        success: true,
        message: 'Recruiter profiles retrieved successfully',
        data: profiles.map(toRecruiterResponse),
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
        data: toRecruiterResponse(profile),
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  getWorkerProfileByUserId = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;

      if (!userId) {
        res.status(400).json({
          success: false,
          message: 'Worker user ID is required',
        });
        return;
      }

      const profile = await this.getWorkerProfile.execute(userId);

      res.status(200).json({
        success: true,
        message: 'Worker profile retrieved successfully',
        data: {
          id: profile.id,
          userId: profile.userId,
          professionalTitle: profile.professionalTitle,
          skills: profile.skills,
          experience: profile.experience,
          education: profile.education,
          location: profile.location,
          bio: profile.bio,
          resumeUrl: profile.resumeUrl,
        },
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Worker profile not found',
      });
    }
  };
}
