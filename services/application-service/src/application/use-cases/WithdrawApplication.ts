import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

interface WithdrawApplicationInput {
  applicationId: string;
  workerId: string;
}

export class WithdrawApplication {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: WithdrawApplicationInput): Promise<Application> {
    const application = await this.applicationRepository.findById(input.applicationId);

    if (!application) {
      throw new Error('Application not found');
    }

    if (application.workerId !== input.workerId) {
      throw new Error('You are not authorized to withdraw this application');
    }

    if (application.status === 'WITHDRAWN') {
      throw new Error('Application is already withdrawn');
    }

    if (application.status === 'SELECTED') {
      throw new Error('A selected application cannot be withdrawn');
    }

    const updatedApplication = Application.create({
      id: application.id,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
      resumeUrl: application.resumeUrl,
      coverLetter: application.coverLetter,
      status: 'WITHDRAWN',
    });

    return await this.applicationRepository.update(updatedApplication);
  }
}
