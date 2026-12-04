import type { JobRepository } from '../../domain/repositories/JobRepository.js';

interface DeleteJobInput {
  jobId: string;
  recruiterId: string;
}

export class DeleteJob {
  constructor(private readonly jobRepository: JobRepository) {}

  async execute(input: DeleteJobInput): Promise<void> {
    const existingJob = await this.jobRepository.findById(input.jobId);

    if (!existingJob) {
      throw new Error('Job not found');
    }

    if (existingJob.recruiterId !== input.recruiterId) {
      throw new Error('You are not allowed to delete this job');
    }

    await this.jobRepository.delete(input.jobId);
  }
}
