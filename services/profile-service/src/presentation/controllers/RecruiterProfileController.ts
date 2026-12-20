import type { Request, Response } from 'express';

import type { CreateRecruiterProfile } from '../../application/use-cases/CreateRecruiterProfile.js';
import type { GetRecruiterProfile } from '../../application/use-cases/GetRecruiterProfile.js';
import type { UpdateRecruiterProfile } from '../../application/use-cases/UpdateRecruiterProfile.js';
import type { GetPublicRecruiterProfile } from '../../application/use-cases/GetPublicRecruiterProfile.js';
import type { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { UploadRecruiterVerificationDocument } from '../../application/use-cases/UploadRecruiterVerificationDocument.js';
import type { RecruiterVerificationDocumentType } from '../../domain/entities/RecruiterProfile.js';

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
  companyRegistrationNumber: profile.companyRegistrationNumber,
  verificationStatus: profile.verificationStatus,
  verificationDocuments: profile.verificationDocuments.map((document) => ({
    documentType: document.documentType,
    originalName: document.originalName,
    mimeType: document.mimeType,
    size: document.size,
    uploadedAt: document.uploadedAt,
  })),
});

export class RecruiterProfileController {
  constructor(
    private readonly createRecruiterProfile: CreateRecruiterProfile,
    private readonly getRecruiterProfile: GetRecruiterProfile,
    private readonly updateRecruiterProfile: UpdateRecruiterProfile,
    private readonly getPublicRecruiterProfile: GetPublicRecruiterProfile,
    private readonly uploadRecruiterVerificationDocument: UploadRecruiterVerificationDocument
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

  uploadVerificationDocument = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = res.locals.user.userId;

      if (!req.file) {
        res.status(400).json({
          success: false,
          message: 'Please select a PDF document',
        });
        return;
      }

      const documentType = req.body.documentType;

      if (documentType !== 'COMPANY_REGISTRATION' && documentType !== 'RECRUITER_AUTHORIZATION') {
        res.status(400).json({
          success: false,
          message: 'Invalid verification document type',
        });
        return;
      }

      const profile = await this.uploadRecruiterVerificationDocument.execute({
        userId,
        documentType: documentType as RecruiterVerificationDocumentType,
        fileBuffer: req.file.buffer,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
        size: req.file.size,
      });

      res.status(200).json({
        success: true,
        message: 'Verification document uploaded successfully',
        data: {
          verificationStatus: profile.verificationStatus,
          documents: profile.verificationDocuments.map((document) => ({
            documentType: document.documentType,
            originalName: document.originalName,
            mimeType: document.mimeType,
            size: document.size,
            uploadedAt: document.uploadedAt,
          })),
        },
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : 'Unable to upload verification document',
      });
    }
  };
}
