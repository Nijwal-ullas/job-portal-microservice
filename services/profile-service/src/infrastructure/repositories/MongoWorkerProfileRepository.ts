import { WorkerProfile } from '../../domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../domain/repositories/WorkerProfileRepository.js';
import { WorkerProfileModel } from '../database/WorkerProfileModel.js';

export class MongoWorkerProfileRepository implements WorkerProfileRepository {
  private toDomain(document: {
    id: string;
    userId: string;
    professionalTitle: string;
    skills: string[];
    experience: number;
    education: string;
    location: string;
    bio: string;
    resumeUrl?: string;
    atsResumeId?: string;
  }): WorkerProfile {
    return WorkerProfile.create({
      id: document.id,
      userId: document.userId,
      professionalTitle: document.professionalTitle,
      skills: document.skills,
      experience: document.experience,
      education: document.education,
      location: document.location,
      bio: document.bio,
      resumeUrl: document.resumeUrl,
      atsResumeId: document.atsResumeId,
    });
  }

  async save(profile: WorkerProfile): Promise<WorkerProfile> {
    const savedProfile = await WorkerProfileModel.create({
      userId: profile.userId,
      professionalTitle: profile.professionalTitle,
      skills: profile.skills,
      experience: profile.experience,
      education: profile.education,
      location: profile.location,
      bio: profile.bio,
      resumeUrl: profile.resumeUrl,
      atsResumeId: profile.atsResumeId,
    });

    return this.toDomain(savedProfile);
  }

  async findByUserId(userId: string): Promise<WorkerProfile | null> {
    const document = await WorkerProfileModel.findOne({ userId });

    if (!document) return null;

    return this.toDomain(document);
  }

  async findById(id: string): Promise<WorkerProfile | null> {
    const document = await WorkerProfileModel.findById(id);

    if (!document) return null;

    return this.toDomain(document);
  }

  async findAll(): Promise<WorkerProfile[]> {
    const documents = await WorkerProfileModel.find().sort({
      createdAt: -1,
    });

    return documents.map((document) => this.toDomain(document));
  }

  async update(profile: WorkerProfile): Promise<WorkerProfile> {
    const updatedProfile = await WorkerProfileModel.findByIdAndUpdate(
      profile.id,
      {
        userId: profile.userId,
        professionalTitle: profile.professionalTitle,
        skills: profile.skills,
        experience: profile.experience,
        education: profile.education,
        location: profile.location,
        bio: profile.bio,
        resumeUrl: profile.resumeUrl,
        atsResumeId: profile.atsResumeId,
      },
      { new: true, runValidators: true }
    );

    if (!updatedProfile) {
      throw new Error('Worker profile not found');
    }

    return this.toDomain(updatedProfile);
  }
}
