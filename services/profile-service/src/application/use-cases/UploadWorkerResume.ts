import { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../domain/repositories/WorkerProfileRepository.js';
import type { ResumeStorage } from '../services/ResumeStorage.js';

export class UploadWorkerResume {
  constructor(
    private readonly workerProfileRepository: WorkerProfileRepository,
    private readonly resumeStorage: ResumeStorage
  ) {}

  async execute(input: {
    userId: string;
    fileBuffer: Buffer;
    atsResumeId: string;
  }): Promise<WorkerProfile> {
    const existingProfile = await this.workerProfileRepository.findByUserId(input.userId);

    if (!existingProfile) {
      throw new Error('Please create your worker profile first');
    }

    if (!input.atsResumeId?.trim()) {
      throw new Error('ATS resume ID is required');
    }

    const resumeUrl = await this.resumeStorage.upload(input.fileBuffer, input.userId);

    const updatedProfile = WorkerProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      professionalTitle: existingProfile.professionalTitle,
      skills: existingProfile.skills,
      experience: existingProfile.experience,
      education: existingProfile.education,
      location: existingProfile.location,
      bio: existingProfile.bio,
      resumeUrl,
      atsResumeId: input.atsResumeId,
    });

    return this.workerProfileRepository.update(updatedProfile);
  }
}
