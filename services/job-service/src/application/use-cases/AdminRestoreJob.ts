import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import { Job } from '../../domain/entities/Job.js';

interface AdminRestoreJobInput {
  jobId: string;
}

export class AdminRestoreJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: AdminRestoreJobInput): Promise<Job> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    if (!existingJob.isArchived) {
      throw new Error('This job is not archived');
    }

    const restoredJob = Job.create({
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
      isArchived: false,
      archivedAt: undefined,
      archivedBy: undefined,
      archiveReason: undefined,
    });

    return this.jobRepository.update(restoredJob);
  }
}
