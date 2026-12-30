import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { ApplicationError } from '../errors/ApplicationError.js';

export class VerifyInterviewApplicationAccess {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: { applicationId: string; workerId: string }): Promise<Application> {
    const applicationId = input.applicationId?.trim();
    const workerId = input.workerId?.trim();

    if (!applicationId || !workerId) {
      throw new ApplicationError('Application ID and worker ID are required', 400);
    }

    const application = await this.applicationRepository.findById(applicationId);

    if (!application || application.workerId !== workerId) {
      throw new ApplicationError('Application not found or access denied', 404);
    }

    return application;
  }
}
