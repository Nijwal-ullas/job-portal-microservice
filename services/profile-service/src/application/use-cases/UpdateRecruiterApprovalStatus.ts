import { randomUUID } from 'node:crypto';

import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterApprovalStatus } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';
import type { NotificationPublisher } from '../interfaces/NotificationPublisher.js';

interface UpdateRecruiterApprovalInput {
  profileId: string;
  approvalStatus: RecruiterApprovalStatus;
}

export class UpdateRecruiterApprovalStatus {
  constructor(
    private readonly recruiterProfileRepository: RecruiterProfileRepository,
    private readonly notificationPublisher: NotificationPublisher
  ) {}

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

    const savedProfile = await this.recruiterProfileRepository.update(updatedProfile);

    if (
      input.approvalStatus !== existingProfile.approvalStatus &&
      (input.approvalStatus === 'APPROVED' || input.approvalStatus === 'REJECTED')
    ) {
      const isApproved = input.approvalStatus === 'APPROVED';

      await this.notificationPublisher.publish(randomUUID(), [
        {
          userId: savedProfile.userId,
          title: isApproved ? 'Recruiter account approved' : 'Recruiter account rejected',
          message: isApproved
            ? 'Your recruiter account has been approved. You can now access recruiter features.'
            : 'Your recruiter account approval was rejected. Please contact support for further information.',
          type: isApproved ? 'RECRUITER_APPROVED' : 'RECRUITER_REJECTED',
          referenceType: 'RECRUITER_PROFILE',
          referenceId: savedProfile.id,
        },
      ]);
    }

    return savedProfile;
  }
}
