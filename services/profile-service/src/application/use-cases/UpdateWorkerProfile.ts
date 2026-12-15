import { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../domain/repositories/WorkerProfileRepository.js';

interface UpdateWorkerProfileInput {
  userId: string;
  professionalTitle?: string;
  skills?: string[];
  experience?: number;
  education?: string;
  location?: string;
  bio?: string;
  resumeUrl?: string;
  atsResumeId?: string;
}

export class UpdateWorkerProfile {
  constructor(private readonly workerProfileRepository: WorkerProfileRepository) {}

  async execute(input: UpdateWorkerProfileInput): Promise<WorkerProfile> {
    const existingProfile = await this.workerProfileRepository.findByUserId(input.userId);

    if (!existingProfile) {
      throw new Error('Worker profile not found');
    }

    const updatedProfile = WorkerProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      professionalTitle: input.professionalTitle ?? existingProfile.professionalTitle,
      skills: input.skills ?? existingProfile.skills,
      experience: input.experience ?? existingProfile.experience,
      education: input.education ?? existingProfile.education,
      location: input.location ?? existingProfile.location,
      bio: input.bio ?? existingProfile.bio,
      resumeUrl: input.resumeUrl ?? existingProfile.resumeUrl,
      atsResumeId: input.atsResumeId ?? existingProfile.atsResumeId,
    });

    return this.workerProfileRepository.update(updatedProfile);
  }
}
