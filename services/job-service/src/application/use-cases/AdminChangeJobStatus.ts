import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import { Job } from '../../domain/entities/Job.js';
import type { JobStatus } from '../../domain/entities/Job.js';

interface AdminChangeJobStatusInput {
  jobId: string;
  status: JobStatus;
}

export class AdminChangeJobStatus {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: AdminChangeJobStatusInput): Promise<Job> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    const updatedJob = Job.create({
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
      status: input.status,
      isArchived: existingJob.isArchived,
      archivedAt: existingJob.archivedAt,
      archivedBy: existingJob.archivedBy,
      archiveReason: existingJob.archiveReason,
    });

    return this.jobRepository.update(updatedJob);
  }
}
