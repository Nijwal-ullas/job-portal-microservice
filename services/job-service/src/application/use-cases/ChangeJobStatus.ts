import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import { Job } from '../../domain/entities/Job.js';
import type { HttpApplicationServiceClient } from '../../infrastructure/clients/HttpApplicationServiceClient.js';

type ChangeJobStatusInput = {
  jobId: string;
  recruiterId: string;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
};

export class ChangeJobStatus {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly applicationServiceClient: HttpApplicationServiceClient
  ) {}

  async execute(input: ChangeJobStatusInput): Promise<Job> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    if (existingJob.recruiterId !== input.recruiterId) {
      throw new Error('You are not allowed to change this job');
    }

    if (existingJob.isArchived) {
      throw new Error('This job is archived and its status cannot be changed');
    }

    if (existingJob.status === 'CLOSED' && input.status !== 'CLOSED') {
      throw new Error('A closed job cannot be reopened');
    }

    if (input.status === 'CLOSED' && existingJob.status !== 'CLOSED') {
      await this.applicationServiceClient.closeJobApplications(existingJob.id, input.recruiterId);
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
