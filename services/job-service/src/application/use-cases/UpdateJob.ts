import { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';

type UpdateJobInput = {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
};

export class UpdateJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: UpdateJobInput): Promise<Job> {
    const existingJob = await this.jobRepository.findById(input.id);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    if (existingJob.recruiterId !== input.recruiterId) {
      throw new Error('You are not allowed to update this job');
    }

    if (existingJob.isArchived) {
      throw new Error('This job is archived and cannot be edited');
    }

    if (existingJob.status === 'CLOSED') {
      throw new Error('A closed job cannot be edited');
    }

    const updatedJob = Job.create({
      ...input,
      status: existingJob.status,
      isArchived: existingJob.isArchived,
      archivedAt: existingJob.archivedAt,
      archivedBy: existingJob.archivedBy,
      archiveReason: existingJob.archiveReason,
    });

    return this.jobRepository.update(updatedJob);
  }
}
