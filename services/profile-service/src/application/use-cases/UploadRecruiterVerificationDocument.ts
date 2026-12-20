import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';

import type {
  RecruiterVerificationDocumentType,
  RecruiterVerificationDocument,
} from '../../domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

import type { RecruiterDocumentStorage } from '../services/RecruiterDocumentStorage.js';

interface UploadRecruiterVerificationDocumentInput {
  userId: string;
  documentType: RecruiterVerificationDocumentType;
  fileBuffer: Buffer;
  originalName: string;
  mimeType: string;
  size: number;
}

export class UploadRecruiterVerificationDocument {
  constructor(
    private readonly recruiterProfileRepository: RecruiterProfileRepository,
    private readonly documentStorage: RecruiterDocumentStorage
  ) {}

  async execute(input: UploadRecruiterVerificationDocumentInput): Promise<RecruiterProfile> {
    const existingProfile = await this.recruiterProfileRepository.findByUserId(input.userId);

    if (!existingProfile) {
      throw new Error('Recruiter profile not found');
    }

    this.validateDocument(input);

    const uploadedDocument = await this.documentStorage.upload(
      input.fileBuffer,
      input.userId,
      input.documentType,
      input.originalName
    );

    const newDocument: RecruiterVerificationDocument = {
      documentType: input.documentType,
      storageKey: uploadedDocument.storageKey,
      originalName: uploadedDocument.originalName,
      mimeType: uploadedDocument.mimeType,
      size: uploadedDocument.size,
      uploadedAt: uploadedDocument.uploadedAt,
    };

    const previousDocument = existingProfile.verificationDocuments.find(
      (document) => document.documentType === input.documentType
    );

    const verificationDocuments = [
      ...existingProfile.verificationDocuments.filter(
        (document) => document.documentType !== input.documentType
      ),
      newDocument,
    ];

    const hasCompanyRegistration = verificationDocuments.some(
      (document) => document.documentType === 'COMPANY_REGISTRATION'
    );

    const hasRecruiterAuthorization = verificationDocuments.some(
      (document) => document.documentType === 'RECRUITER_AUTHORIZATION'
    );

    const verificationStatus =
      hasCompanyRegistration && hasRecruiterAuthorization
        ? 'SUBMITTED'
        : existingProfile.verificationStatus === 'UNDER_REVIEW'
          ? 'UNDER_REVIEW'
          : 'NOT_SUBMITTED';

    const updatedProfile = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: existingProfile.approvalStatus,

      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus,
      verificationDocuments,
      approvalReviewHistory: existingProfile.approvalReviewHistory,
    });

    try {
      const savedProfile = await this.recruiterProfileRepository.update(updatedProfile);

      if (previousDocument) {
        try {
          await this.documentStorage.delete(previousDocument.storageKey);
        } catch (error) {
          console.error('Unable to delete replaced recruiter verification document:', error);
        }
      }

      return savedProfile;
    } catch (error) {
      try {
        await this.documentStorage.delete(uploadedDocument.storageKey);
      } catch (cleanupError) {
        console.error('Unable to clean up uploaded recruiter document:', cleanupError);
      }

      throw error;
    }
  }

  private validateDocument(input: UploadRecruiterVerificationDocumentInput): void {
    if (!input.fileBuffer || input.fileBuffer.length === 0) {
      throw new Error('Please select a document');
    }

    if (input.size > 5 * 1024 * 1024) {
      throw new Error('Document size must not exceed 5 MB');
    }

    if (input.mimeType !== 'application/pdf') {
      throw new Error('Only PDF documents are allowed');
    }

    if (!input.originalName.toLowerCase().endsWith('.pdf')) {
      throw new Error('Document must have a PDF extension');
    }

    const pdfSignature = input.fileBuffer.subarray(0, 5).toString('ascii');

    if (pdfSignature !== '%PDF-') {
      throw new Error('Invalid PDF document');
    }

    if (
      input.documentType !== 'COMPANY_REGISTRATION' &&
      input.documentType !== 'RECRUITER_AUTHORIZATION'
    ) {
      throw new Error('Invalid verification document type');
    }
  }
}
