import type { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { ApplicationError } from '../errors/ApplicationError.js';

export class VerifyAtsApplicationAccess {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: {
    applicationId: string;
    recruiterId: string;
    atsResumeId: string;
  }): Promise<Application> {
    const applicationId = input.applicationId?.trim();
    const recruiterId = input.recruiterId?.trim();
    const atsResumeId = input.atsResumeId?.trim();

    if (!applicationId || !recruiterId || !atsResumeId) {
      throw new ApplicationError(
        'Application ID, recruiter ID and ATS resume ID are required',
        400
      );
    }

    const application = await this.applicationRepository.findById(applicationId);

    if (
      !application ||
      application.recruiterId !== recruiterId ||
      application.atsResumeId !== atsResumeId
    ) {
      throw new ApplicationError('Application or ATS access not found', 404);
    }

    return application;
  }
}
