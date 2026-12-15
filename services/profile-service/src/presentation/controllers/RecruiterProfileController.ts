import type { Request, Response } from 'express';

import type { CreateRecruiterProfile } from '../../application/use-cases/CreateRecruiterProfile.js';
import type { GetRecruiterProfile } from '../../application/use-cases/GetRecruiterProfile.js';
import type { UpdateRecruiterProfile } from '../../application/use-cases/UpdateRecruiterProfile.js';
import type { GetPublicRecruiterProfile } from '../../application/use-cases/GetPublicRecruiterProfile.js';
import type { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';

const toRecruiterProfileResponse = (profile: RecruiterProfile) => ({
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

export class RecruiterProfileController {
  constructor(
    private readonly createRecruiterProfile: CreateRecruiterProfile,
    private readonly getRecruiterProfile: GetRecruiterProfile,
    private readonly updateRecruiterProfile: UpdateRecruiterProfile,
    private readonly getPublicRecruiterProfile: GetPublicRecruiterProfile
  ) {}

  create = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.createRecruiterProfile.execute({
        ...req.body,
        userId,
      });

      res.status(201).json({
        success: true,
        message: 'Recruiter profile created successfully. Awaiting admin approval.',
        data: toRecruiterProfileResponse(profile),
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  get = async (_req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.getRecruiterProfile.execute(userId);

      res.status(200).json({
        success: true,
        data: toRecruiterProfileResponse(profile),
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  update = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      const profile = await this.updateRecruiterProfile.execute({
        ...req.body,
        userId,
      });

      res.status(200).json({
        success: true,
        message: 'Recruiter profile updated successfully. Approval status remains unchanged.',
        data: toRecruiterProfileResponse(profile),
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };

  getPublicProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = String(req.params.userId);

      const profile = await this.getPublicRecruiterProfile.execute(userId);

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Something went wrong',
      });
    }
  };
}
