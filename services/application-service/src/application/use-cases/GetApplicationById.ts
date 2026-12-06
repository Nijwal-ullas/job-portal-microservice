import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

export class GetApplicationById {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(applicationId: string): Promise<Application> {
    if (!applicationId) {
      throw new Error('Application ID is required');
    }

    const application = await this.applicationRepository.findById(applicationId);

    if (!application) {
      throw new Error('Application not found');
    }

    return application;
  }
}
