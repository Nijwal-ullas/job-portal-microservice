import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { ApplicationError } from '../errors/ApplicationError.js';

export class VerifyRecruiterWorkerAccess {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: { recruiterId: string; workerId: string }): Promise<void> {
    const recruiterId = input.recruiterId?.trim();
    const workerId = input.workerId?.trim();

    if (!recruiterId || !workerId) {
      throw new ApplicationError('Recruiter ID and worker ID are required', 400);
    }

    const hasApplied = await this.applicationRepository.existsByRecruiterAndWorker(
      recruiterId,
      workerId
    );

    if (!hasApplied) {
      throw new ApplicationError('No application found for this worker and recruiter', 404);
    }
  }
}
