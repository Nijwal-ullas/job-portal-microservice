import type { ApplicationStatus } from '../../domain/entities/Application.js';
import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

interface ChangeApplicationStatusInput {
  applicationId: string;
  recruiterId: string;
  status: ApplicationStatus;
}

export class ChangeApplicationStatus {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: ChangeApplicationStatusInput): Promise<Application> {
    const application = await this.applicationRepository.findById(input.applicationId);

    if (!application) {
      throw new Error('Application not found');
    }

    if (application.recruiterId !== input.recruiterId) {
      throw new Error('You are not authorized to update this application');
    }

    if (application.status === 'WITHDRAWN') {
      throw new Error('Cannot update a withdrawn application');
    }

    const updatedApplication = Application.create({
      id: application.id,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
      resumeUrl: application.resumeUrl,
      coverLetter: application.coverLetter,
      status: input.status,
    });

    return await this.applicationRepository.update(updatedApplication);
  }
}
