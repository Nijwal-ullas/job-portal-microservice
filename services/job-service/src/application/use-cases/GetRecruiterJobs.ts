import type { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';

export class GetRecruiterJobs {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(recruiterId: string): Promise<Job[]> {
    return this.jobRepository.findByRecruiterId(recruiterId);
  }
}
