import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';

import type {
  RecruiterVerificationDocument,
  RecruiterApprovalReview,
} from '../../domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

import { RecruiterProfileModel } from '../database/RecruiterProfileModel.js';

export class MongoRecruiterProfileRepository implements RecruiterProfileRepository {
  async save(profile: RecruiterProfile): Promise<RecruiterProfile> {
    const savedProfile = await RecruiterProfileModel.create({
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
      verificationDocuments: profile.verificationDocuments,
      approvalReviewHistory: profile.approvalReviewHistory,
    });

    return this.toDomain(savedProfile);
  }

  async findByUserId(userId: string): Promise<RecruiterProfile | null> {
    const profile = await RecruiterProfileModel.findOne({ userId });

    if (!profile) return null;

    return this.toDomain(profile);
  }

  async findById(id: string): Promise<RecruiterProfile | null> {
    const profile = await RecruiterProfileModel.findById(id);

    if (!profile) return null;

    return this.toDomain(profile);
  }

  async update(profile: RecruiterProfile): Promise<RecruiterProfile> {
    const updatedProfile = await RecruiterProfileModel.findByIdAndUpdate(
      profile.id,
      {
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
        verificationDocuments: profile.verificationDocuments,
        approvalReviewHistory: profile.approvalReviewHistory,
      },
      { new: true, runValidators: true }
    );

    if (!updatedProfile) {
      throw new Error('Recruiter profile not found');
    }

    return this.toDomain(updatedProfile);
  }

  async findAll(): Promise<RecruiterProfile[]> {
    const profiles = await RecruiterProfileModel.find().sort({
      createdAt: -1,
    });

    return profiles.map((profile) => this.toDomain(profile));
  }

  private toDomain(profile: typeof RecruiterProfileModel.prototype): RecruiterProfile {
    return RecruiterProfile.create({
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

      verificationDocuments: (profile.verificationDocuments ?? []).map(
        (document: RecruiterVerificationDocument): RecruiterVerificationDocument => ({
          documentType: document.documentType,
          storageKey: document.storageKey,
          originalName: document.originalName,
          mimeType: document.mimeType,
          size: document.size,
          uploadedAt: document.uploadedAt,
        })
      ),

      approvalReviewHistory: (profile.approvalReviewHistory ?? []).map(
        (review: RecruiterApprovalReview): RecruiterApprovalReview => ({
          reviewedBy: review.reviewedBy,
          previousStatus: review.previousStatus,
          newStatus: review.newStatus,
          reason: review.reason,
          reviewedAt: review.reviewedAt,
        })
      ),
    });
  }
}
