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
    originalFileName: string;
  }): Promise<WorkerProfile> {
    const existingProfile = await this.workerProfileRepository.findByUserId(input.userId);

    if (!existingProfile) {
      throw new Error('Please create your worker profile first');
    }

    const resumeUrl = await this.resumeStorage.upload(
      input.fileBuffer,
      input.userId,
      input.originalFileName
    );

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
    });

    return this.workerProfileRepository.update(updatedProfile);
  }
}
