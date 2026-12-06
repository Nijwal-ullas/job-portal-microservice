import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

export class GetRecruiterApplications {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(recruiterId: string): Promise<Application[]> {
    if (!recruiterId) {
      throw new Error('Recruiter ID is required');
    }

    return await this.applicationRepository.findByRecruiterId(recruiterId);
  }
}
