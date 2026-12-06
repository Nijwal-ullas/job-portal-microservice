import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

export class GetJobApplications {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(jobId: string, recruiterId: string): Promise<Application[]> {
    if (!jobId) {
      throw new Error('Job ID is required');
    }

    if (!recruiterId) {
      throw new Error('Recruiter ID is required');
    }

    const applications = await this.applicationRepository.findByJobId(jobId);

    return applications.filter((application) => application.recruiterId === recruiterId);
  }
}
