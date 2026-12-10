import { randomUUID } from 'node:crypto';

import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

interface JobDetails {
  id: string;
  recruiterId: string;
  status: string;
}

export interface JobServiceClient {
  getJobById(jobId: string): Promise<JobDetails | null>;
}

interface ApplyForJobInput {
  jobId: string;
  workerId: string;
  resumeUrl: string;
  coverLetter?: string;
}

export class ApplyForJob {
  constructor(
    private readonly applicationRepository: ApplicationRepository,
    private readonly jobServiceClient: JobServiceClient
  ) {}

  async execute(input: ApplyForJobInput): Promise<Application> {
    const job = await this.jobServiceClient.getJobById(input.jobId);

    if (!job) {
      throw new Error('Job not found');
    }

    if (job.status !== 'PUBLISHED') {
      throw new Error('This job is not accepting applications');
    }

    const existingApplication = await this.applicationRepository.findByWorkerAndJob(
      input.workerId,
      input.jobId
    );

    if (existingApplication && existingApplication.status !== 'WITHDRAWN') {
      throw new Error('You have already applied for this job');
    }

    const application = Application.create({
      id: randomUUID(),
      jobId: input.jobId,
      workerId: input.workerId,
      recruiterId: job.recruiterId,
      resumeUrl: input.resumeUrl,
      coverLetter: input.coverLetter,
      status: 'PENDING',
    });

    return await this.applicationRepository.save(application);
  }
}
