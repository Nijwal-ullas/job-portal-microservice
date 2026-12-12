import type { JobRepository } from '../../domain/repositories/JobRepository.js';

interface AdminDeleteJobInput {
  jobId: string;
}

export class AdminDeleteJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: AdminDeleteJobInput): Promise<void> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    await this.jobRepository.delete(input.jobId);
  }
}
