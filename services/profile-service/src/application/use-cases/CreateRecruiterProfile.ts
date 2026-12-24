import { randomUUID } from 'node:crypto';

import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';
import type { AdminDirectory } from '../interfaces/AdminDirectory.js';
import type { NotificationPublisher } from '../interfaces/NotificationPublisher.js';

interface CreateRecruiterProfileInput {
  userId: string;
  companyName: string;
  recruiterName: string;
  companyEmail: string;
  phone: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
}

export class CreateRecruiterProfile {
  constructor(
    private readonly recruiterProfileRepository: RecruiterProfileRepository,
    private readonly adminDirectory: AdminDirectory,
    private readonly notificationPublisher: NotificationPublisher
  ) {}

  async execute(input: CreateRecruiterProfileInput): Promise<RecruiterProfile> {
    const existingProfile = await this.recruiterProfileRepository.findByUserId(input.userId);

    if (existingProfile) {
      throw new Error('Recruiter profile already exists');
    }

    const profile = RecruiterProfile.create({
      id: crypto.randomUUID(),
      ...input,
      approvalStatus: 'PENDING',
    });

    const savedProfile = await this.recruiterProfileRepository.save(profile);

    const adminIds = await this.adminDirectory.getActiveAdminIds();

    if (adminIds.length > 0) {
      await this.notificationPublisher.publish(
        randomUUID(),
        adminIds.map((adminId) => ({
          userId: adminId,
          senderId: savedProfile.userId,
          title: 'New recruiter approval request',
          message: `${savedProfile.recruiterName} from ${savedProfile.companyName} has submitted a recruiter profile for approval.`,
          type: 'RECRUITER_APPROVAL_REQUESTED' as const,
          referenceType: 'RECRUITER_PROFILE' as const,
          referenceId: savedProfile.id,
        }))
      );
    }

    return savedProfile;
  }
}
