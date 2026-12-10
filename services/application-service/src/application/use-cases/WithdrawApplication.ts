import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { ApplicationError } from '../errors/ApplicationError.js';

interface WithdrawApplicationInput {
  applicationId: string;
  workerId: string;
}

export class WithdrawApplication {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: WithdrawApplicationInput): Promise<Application> {
    const application = await this.applicationRepository.findById(input.applicationId);

    if (!application) {
      throw new ApplicationError('Application not found', 404);
    }

    if (application.workerId !== input.workerId) {
      throw new ApplicationError('You are not authorized to withdraw this application', 403);
    }

    if (application.status === 'WITHDRAWN') {
      throw new ApplicationError('Application is already withdrawn', 409);
    }

    if (application.status === 'SELECTED') {
      throw new ApplicationError('A selected application cannot be withdrawn', 409);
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

    return this.applicationRepository.update(updatedApplication);
  }
}
