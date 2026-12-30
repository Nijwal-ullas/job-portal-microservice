import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { ApplicationError } from '../errors/ApplicationError.js';

export class VerifyMessageApplicationAccess {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: { applicationId: string; userId: string }): Promise<Application> {
    const applicationId = input.applicationId?.trim();
    const userId = input.userId?.trim();

    if (!applicationId || !userId) {
      throw new ApplicationError('Application ID and user ID are required', 400);
    }

    const application = await this.applicationRepository.findById(applicationId);

    if (!application) {
      throw new ApplicationError('Application not found', 404);
    }

    const isWorker = application.workerId === userId;
    const isRecruiter = application.recruiterId === userId;

    if (!isWorker && !isRecruiter) {
      throw new ApplicationError('You are not a participant in this application', 403);
    }

    return application;
  }
}
