import type { WorkerProfileRepository } from '../../domain/repositories/WorkerProfileRepository.js';
import { WorkerProfile } from '../../domain/entities/WorkerProfile.js';

export class GetWorkerProfile {
  constructor(private readonly workerProfileRepository: WorkerProfileRepository) {}

  async execute(userId: string): Promise<WorkerProfile> {
    const profile = await this.workerProfileRepository.findByUserId(userId);

    if (!profile) {
      throw new Error('Worker profile not found');
    }

    return profile;
  }
}
