import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';

import type { RecruiterApprovalStatus } from '../../domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

interface UpdateRecruiterApprovalInput {
  profileId: string;
  approvalStatus: RecruiterApprovalStatus;
}

export class UpdateRecruiterApprovalStatus {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(input: UpdateRecruiterApprovalInput): Promise<RecruiterProfile> {
    const existingProfile = await this.recruiterProfileRepository.findById(input.profileId);

    if (!existingProfile) {
      throw new Error('Recruiter profile not found');
    }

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

      approvalStatus: input.approvalStatus,

      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus: existingProfile.verificationStatus,
      verificationDocuments: existingProfile.verificationDocuments,
      approvalReviewHistory: existingProfile.approvalReviewHistory,
    });

    return this.recruiterProfileRepository.update(updatedProfile);
  }
}
