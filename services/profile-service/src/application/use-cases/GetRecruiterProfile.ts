import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

export class GetRecruiterProfile {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(userId: string): Promise<RecruiterProfile> {
    const profile = await this.recruiterProfileRepository.findByUserId(userId);

    if (!profile) {
      throw new Error('Recruiter profile not found');
    }

    return profile;
  }
}
