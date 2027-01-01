import { randomUUID } from 'node:crypto';

import type { NotificationPublisher } from '../interfaces/NotificationPublisher.js';
import type { ProfileServiceClient } from '../interfaces/ProfileServiceClient.js';
import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

interface JobDetails {
  id: string;
  recruiterId: string;
  status: string;
  openings: number;
  isArchived: boolean;
}

export interface JobServiceClient {
  getJobById(jobId: string): Promise<JobDetails | null>;
}

interface ApplyForJobInput {
  jobId: string;
  workerId: string;
  accessToken: string;
  coverLetter?: string;
}

export class ApplyForJob {
  constructor(
    private readonly applicationRepository: ApplicationRepository,
    private readonly jobServiceClient: JobServiceClient,
    private readonly notificationPublisher: NotificationPublisher,
    private readonly profileServiceClient: ProfileServiceClient
  ) {}

  async execute(input: ApplyForJobInput): Promise<Application> {
    if (!input.accessToken?.trim()) {
      throw new Error('Authentication token is required');
    }

    const profile = await this.profileServiceClient.getMyWorkerProfile(input.accessToken);

    if (profile.userId !== input.workerId) {
      throw new Error('Worker profile does not match authenticated user');
    }

    const resumeUrl = profile.resumeUrl?.trim();

    if (!resumeUrl) {
      throw new Error('Please upload your resume before applying');
    }

    const job = await this.jobServiceClient.getJobById(input.jobId);

    if (!job) {
      throw new Error('Job not found');
    }

    if (job.isArchived) {
      throw new Error('This job is no longer accepting applications');
    }

    if (job.status !== 'PUBLISHED') {
      throw new Error('This job is not accepting applications');
    }

    if (job.openings <= 0) {
      throw new Error('No openings available for this job');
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
      resumeUrl,
      coverLetter: input.coverLetter,
      status: 'PENDING',
    });

    const savedApplication = await this.applicationRepository.save(application);

    await this.notificationPublisher.publish(randomUUID(), [
      {
        userId: savedApplication.workerId,
        title: 'Application submitted',
        message: 'Your job application has been submitted successfully.',
        type: 'APPLICATION_SUBMITTED',
        referenceType: 'APPLICATION',
        referenceId: savedApplication.id,
      },
      {
        userId: savedApplication.recruiterId,
        senderId: savedApplication.workerId,
        title: 'New job application',
        message: 'A worker has submitted an application for your job.',
        type: 'NEW_APPLICATION',
        referenceType: 'APPLICATION',
        referenceId: savedApplication.id,
      },
    ]);

    return savedApplication;
  }
}
