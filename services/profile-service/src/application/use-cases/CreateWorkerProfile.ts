import { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../domain/repositories/WorkerProfileRepository.js';

interface CreateWorkerProfileInput {
  userId: string;
  professionalTitle: string;
  skills: string[];
  experience: number;
  education: string;
  location: string;
  bio: string;
  resumeUrl?: string;
}

export class CreateWorkerProfile {
  constructor(private readonly workerProfileRepository: WorkerProfileRepository) {}

  async execute(input: CreateWorkerProfileInput): Promise<WorkerProfile> {
    const existingProfile = await this.workerProfileRepository.findByUserId(input.userId);

    if (existingProfile) {
      throw new Error('Worker profile already exists');
    }

    const profile = WorkerProfile.create({
      id: crypto.randomUUID(),
      ...input,
      approvalStatus: 'PENDING',
    });

    return this.workerProfileRepository.save(profile);
  }
}
