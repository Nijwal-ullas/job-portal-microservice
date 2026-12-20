import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

interface UpdateRecruiterProfileInput {
  userId: string;
  companyName?: string;
  recruiterName?: string;
  companyEmail?: string;
  phone?: string;
  website?: string;
  industry?: string;
  description?: string;
  location?: string;
}

export class UpdateRecruiterProfile {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(input: UpdateRecruiterProfileInput): Promise<RecruiterProfile> {
    const existingProfile = await this.recruiterProfileRepository.findByUserId(input.userId);

    if (!existingProfile) {
      throw new Error('Recruiter profile not found');
    }

    const updatedProfile = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,

      companyName: input.companyName ?? existingProfile.companyName,
      recruiterName: input.recruiterName ?? existingProfile.recruiterName,
      companyEmail: input.companyEmail ?? existingProfile.companyEmail,
      phone: input.phone ?? existingProfile.phone,
      website: input.website ?? existingProfile.website,
      industry: input.industry ?? existingProfile.industry,
      description: input.description ?? existingProfile.description,
      location: input.location ?? existingProfile.location,

      approvalStatus: existingProfile.approvalStatus,

      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus: existingProfile.verificationStatus,
      verificationDocuments: existingProfile.verificationDocuments,
      approvalReviewHistory: existingProfile.approvalReviewHistory,
    });

    return this.recruiterProfileRepository.update(updatedProfile);
  }
}
