import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import { Job } from '../../domain/entities/Job.js';

interface AdminArchiveJobInput {
  jobId: string;
  adminId: string;
  reason?: string;
}

export class AdminArchiveJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: AdminArchiveJobInput): Promise<Job> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    if (existingJob.isArchived) {
      throw new Error('This job is already archived');
    }

    if (!input.adminId?.trim()) {
      throw new Error('Admin ID is required');
    }

    const archivedJob = Job.create({
      id: existingJob.id,
      recruiterId: existingJob.recruiterId,
      title: existingJob.title,
      description: existingJob.description,
      location: existingJob.location,
      employmentType: existingJob.employmentType,
      workMode: existingJob.workMode,
      experienceMin: existingJob.experienceMin,
      experienceMax: existingJob.experienceMax,
      salaryMin: existingJob.salaryMin,
      salaryMax: existingJob.salaryMax,
      skills: existingJob.skills,
      openings: existingJob.openings,
      status: existingJob.status,
      isArchived: true,
      archivedAt: new Date(),
      archivedBy: input.adminId,
      archiveReason: input.reason,
    });

    return this.jobRepository.update(archivedJob);
  }
}
