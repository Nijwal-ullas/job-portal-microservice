import { RecruiterProfile } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../domain/repositories/RecruiterProfileRepository.js';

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
  constructor(private readonly recruiterProfileRepository: RecruiterProfileRepository) {}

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

    return this.recruiterProfileRepository.save(profile);
  }
}
