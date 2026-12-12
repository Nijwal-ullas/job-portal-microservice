import type { JobRepository } from '../../domain/repositories/JobRepository.js';
import type { Job } from '../../domain/entities/Job.js';

export class GetAllJobsForAdmin {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(): Promise<Job[]> {
    return this.jobRepository.findAllForAdmin();
  }
}
