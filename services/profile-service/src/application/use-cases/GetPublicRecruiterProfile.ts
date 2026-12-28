import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

export class GetPublicRecruiterProfile {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(userId: string) {
    if (!userId.trim()) {
      throw new Error('Recruiter ID is required');
    }

    const profile = await this.recruiterProfileRepository.findByUserId(userId);

    if (!profile) {
      throw new Error('Recruiter profile not found');
    }

    if (profile.approvalStatus !== 'APPROVED') {
      throw new Error('Recruiter profile is not publicly available');
    }

    return {
      userId: profile.userId,
      companyName: profile.companyName,
      industry: profile.industry,
      description: profile.description,
      location: profile.location,
      website: profile.website,
    };
  }
}
