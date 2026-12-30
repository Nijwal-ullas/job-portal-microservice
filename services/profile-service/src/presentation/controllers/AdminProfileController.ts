import type { Request, Response } from 'express';

import type { GetAllRecruiterProfiles } from '../../application/use-cases/GetAllRecruiterProfiles.js';
import type { UpdateRecruiterApprovalStatus } from '../../application/use-cases/UpdateRecruiterApprovalStatus.js';
import type { GetWorkerProfile } from '../../application/use-cases/GetWorkerProfile.js';
import type { GetRecruiterVerificationDetails } from '../../application/use-cases/GetRecruiterVerificationDetails.js';
import type {
  RecruiterApprovalStatus,
  RecruiterProfile,
} from '../../domain/entities/RecruiterProfile.js';
import type { GetRecruiterVerificationDocumentUrl } from '../../application/use-cases/GetRecruiterVerificationDocumentUrl.js';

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

  companyRegistrationNumber: profile.companyRegistrationNumber,
  verificationStatus: profile.verificationStatus ?? 'NOT_SUBMITTED',

  verificationDocuments: (profile.verificationDocuments ?? []).map((document) => ({
    documentType: document.documentType,
    originalName: document.originalName,
    uploadedAt: document.uploadedAt,
  })),
});

export class AdminProfileController {
  constructor(
    private readonly getAllRecruiterProfiles: GetAllRecruiterProfiles,
    private readonly updateRecruiterApprovalStatus: UpdateRecruiterApprovalStatus,
    private readonly getWorkerProfile: GetWorkerProfile,
    private readonly getRecruiterVerificationDetails: GetRecruiterVerificationDetails,
    private readonly getRecruiterVerificationDocumentUrl: GetRecruiterVerificationDocumentUrl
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

      const { approvalStatus, reason } = req.body as {
        approvalStatus: RecruiterApprovalStatus;
        reason?: string;
      };

      if (!['PENDING', 'APPROVED', 'REJECTED'].includes(approvalStatus)) {
        res.status(400).json({
          success: false,
          message: 'Invalid approval status',
        });
        return;
      }

      const user = res.locals.user as { userId?: string } | undefined;
      const reviewedBy = user?.userId;

      if (!reviewedBy) {
        res.status(401).json({
          success: false,
          message: 'Authenticated admin ID is required',
        });
        return;
      }

      const profile = await this.updateRecruiterApprovalStatus.execute({
        profileId,
        approvalStatus,
        reviewedBy,
        reason,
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

  getRecruiterVerificationDetailsById = async (req: Request, res: Response): Promise<void> => {
    try {
      const profileId = String(req.params.id);

      const profile = await this.getRecruiterVerificationDetails.execute(profileId);

      res.status(200).json({
        success: true,
        message: 'Recruiter verification details retrieved successfully',
        data: {
          id: profile.id,
          companyName: profile.companyName,
          recruiterName: profile.recruiterName,
          companyRegistrationNumber: profile.companyRegistrationNumber,
          approvalStatus: profile.approvalStatus,
          verificationStatus: profile.verificationStatus,
          documents: profile.verificationDocuments.map((document) => ({
            documentType: document.documentType,
            originalName: document.originalName,
            mimeType: document.mimeType,
            size: document.size,
            uploadedAt: document.uploadedAt,
          })),
          approvalReviewHistory: profile.approvalReviewHistory,
        },
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unable to retrieve verification details',
      });
    }
  };

  getRecruiterVerificationDocumentUrlById = async (req: Request, res: Response): Promise<void> => {
    try {
      const profileId = String(req.params.id);
      const documentType = String(req.params.documentType);

      if (!['COMPANY_REGISTRATION', 'RECRUITER_AUTHORIZATION'].includes(documentType)) {
        res.status(400).json({
          success: false,
          message: 'Invalid verification document type',
        });
        return;
      }

      const downloadUrl = await this.getRecruiterVerificationDocumentUrl.execute(
        profileId,
        documentType as 'COMPANY_REGISTRATION' | 'RECRUITER_AUTHORIZATION'
      );

      res.status(200).json({
        success: true,
        message: 'Document download URL generated successfully',
        data: {
          downloadUrl,
          expiresIn: 300,
        },
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message:
          error instanceof Error ? error.message : 'Unable to generate document download URL',
      });
    }
  };
}
