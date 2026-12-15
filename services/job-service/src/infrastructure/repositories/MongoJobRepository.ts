import { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import { JobModel } from '../database/JobModel.js';

export class MongoJobRepository implements JobRepository {
  private toDomain(doc: InstanceType<typeof JobModel>): Job {
    return Job.create({
      id: doc._id.toString(),
      recruiterId: doc.recruiterId,
      title: doc.title,
      description: doc.description,
      location: doc.location,
      employmentType: doc.employmentType,
      workMode: doc.workMode,
      experienceMin: doc.experienceMin,
      experienceMax: doc.experienceMax,
      salaryMin: doc.salaryMin,
      salaryMax: doc.salaryMax,
      skills: doc.skills,
      openings: doc.openings,
      status: doc.status,
      isArchived: doc.isArchived ?? false,
      archivedAt: doc.archivedAt,
      archivedBy: doc.archivedBy,
      archiveReason: doc.archiveReason,
    });
  }

  async save(job: Job): Promise<Job> {
    const doc = await JobModel.create({
      recruiterId: job.recruiterId,
      title: job.title,
      description: job.description,
      location: job.location,
      employmentType: job.employmentType,
      workMode: job.workMode,
      experienceMin: job.experienceMin,
      experienceMax: job.experienceMax,
      salaryMin: job.salaryMin,
      salaryMax: job.salaryMax,
      skills: job.skills,
      openings: job.openings,
      status: job.status,
      isArchived: job.isArchived,
      archivedAt: job.archivedAt,
      archivedBy: job.archivedBy,
      archiveReason: job.archiveReason,
    });

    return this.toDomain(doc);
  }

  async findById(id: string): Promise<Job | null> {
    const doc = await JobModel.findById(id);

    return doc ? this.toDomain(doc) : null;
  }

  async findAll(): Promise<Job[]> {
    const docs = await JobModel.find({
      status: 'PUBLISHED',
      isArchived: { $ne: true },
    });

    return docs.map((doc) => this.toDomain(doc));
  }

  async findByRecruiterId(recruiterId: string): Promise<Job[]> {
    const docs = await JobModel.find({ recruiterId });

    return docs.map((doc) => this.toDomain(doc));
  }

  async update(job: Job): Promise<Job> {
    const doc = await JobModel.findByIdAndUpdate(
      job.id,
      {
        recruiterId: job.recruiterId,
        title: job.title,
        description: job.description,
        location: job.location,
        employmentType: job.employmentType,
        workMode: job.workMode,
        experienceMin: job.experienceMin,
        experienceMax: job.experienceMax,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        skills: job.skills,
        openings: job.openings,
        status: job.status,
        isArchived: job.isArchived,
        archivedAt: job.archivedAt,
        archivedBy: job.archivedBy,
        archiveReason: job.archiveReason,
      },
      { new: true, runValidators: true }
    );

    if (!doc) {
      throw new Error('Job not found');
    }

    return this.toDomain(doc);
  }

  async delete(id: string): Promise<void> {
    await JobModel.findByIdAndDelete(id);
  }

  async findAllForAdmin(): Promise<Job[]> {
    const docs = await JobModel.find().sort({ createdAt: -1 });

    return docs.map((doc) => this.toDomain(doc));
  }
}
