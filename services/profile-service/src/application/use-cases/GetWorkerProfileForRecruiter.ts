import type { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { ApplicantAccessVerifier } from '../interfaces/ApplicantAccessVerifier.js';
import type { GetWorkerProfile } from './GetWorkerProfile.js';

export class GetWorkerProfileForRecruiter {
  constructor(
    private readonly applicantAccessVerifier: ApplicantAccessVerifier,
    private readonly getWorkerProfile: GetWorkerProfile
  ) {}

  async execute(recruiterId: string, workerId: string): Promise<WorkerProfile | null> {
    const isAuthorized = await this.applicantAccessVerifier.canAccessWorkerProfile(
      recruiterId,
      workerId
    );

    if (!isAuthorized) {
      return null;
    }

    return this.getWorkerProfile.execute(workerId);
  }
}
