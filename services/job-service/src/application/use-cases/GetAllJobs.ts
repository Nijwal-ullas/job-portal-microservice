import type { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';

export class GetAllJobs {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(): Promise<Job[]> {
    return this.jobRepository.findAll();
  }
}
