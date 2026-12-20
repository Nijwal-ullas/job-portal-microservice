import type { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

export class GetRecruiterVerificationDetails {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(profileId: string): Promise<RecruiterProfile> {
    const profile = await this.recruiterProfileRepository.findById(profileId);

    if (!profile) {
      throw new Error('Recruiter profile not found');
    }

    return profile;
  }
}
