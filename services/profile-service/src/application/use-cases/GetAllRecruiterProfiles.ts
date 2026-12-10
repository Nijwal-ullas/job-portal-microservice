import type { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

export class GetAllRecruiterProfiles {
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

  async execute(): Promise<RecruiterProfile[]> {
    return this.recruiterProfileRepository.findAll();
  }
}
