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

    if (existingJob.isArchived) {
      throw new Error('This job is archived. Only Admin can manage its archive status');
    }

    if (existingJob.status === 'CLOSED') {
      throw new Error('A closed job cannot be deleted');
    }

    await this.jobRepository.delete(input.jobId);
  }
}
