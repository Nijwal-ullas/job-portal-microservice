import type { Job } from '../../domain/entities/Job.js';
import type { JobRepository } from '../../domain/repositories/JobRepository.js';

export class GetJobById {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(id: string): Promise<Job> {
    const job = await this.jobRepository.findById(id);

    if (!job) {
      throw new Error('Job not found');
    }

    return job;
  }
}
