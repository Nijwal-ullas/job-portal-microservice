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

    const updatedProfile = await this.recruiterProfileRepository.update(
      this.createUpdatedProfile(existingProfile, input.approvalStatus)
    );

    return updatedProfile;
  }

  private createUpdatedProfile(
    profile: RecruiterProfile,
    approvalStatus: RecruiterApprovalStatus
  ): RecruiterProfile {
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
      approvalStatus,
    });
  }
}
