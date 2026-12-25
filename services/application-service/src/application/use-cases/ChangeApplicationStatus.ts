import { randomUUID } from 'node:crypto';

import type { ApplicationStatus } from '../../domain/entities/Application.js';
import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import type { JobServiceClient } from './ApplyForJob.js';
import type { NotificationPublisher } from '../interfaces/NotificationPublisher.js';
import { ApplicationError } from '../errors/ApplicationError.js';

interface ChangeApplicationStatusInput {
  applicationId: string;
  recruiterId: string;
  status: ApplicationStatus;
}

export class ChangeApplicationStatus {
  constructor(
    private readonly applicationRepository: ApplicationRepository,
    private readonly jobServiceClient: JobServiceClient,
    private readonly notificationPublisher: NotificationPublisher
  ) {}

  async execute(input: ChangeApplicationStatusInput): Promise<Application> {
    if (!['SHORTLISTED', 'REJECTED', 'INTERVIEW', 'SELECTED'].includes(input.status)) {
      throw new ApplicationError('Invalid application status', 400);
    }
    const application = await this.applicationRepository.findById(input.applicationId);

    if (!application) {
      throw new Error('Application not found');
    }

    if (application.recruiterId !== input.recruiterId) {
      throw new Error('You are not authorized to update this application');
    }

    if (application.status === 'WITHDRAWN') {
      throw new Error('Cannot update a withdrawn application');
    }

    const job = await this.jobServiceClient.getJobById(application.jobId);

    if (!job) {
      throw new Error('Job not found');
    }

    if (job.recruiterId !== input.recruiterId) {
      throw new Error('You are not authorized to update applicants for this job');
    }

    if (job.isArchived) {
      throw new Error('Cannot update applications for an archived job');
    }

    if (input.status === 'SELECTED' && application.status !== 'SELECTED') {
      const jobApplications = await this.applicationRepository.findByJobId(application.jobId);

      const selectedCount = jobApplications.filter((item) => item.status === 'SELECTED').length;

      if (selectedCount >= job.openings) {
        throw new Error(`You can select a maximum of ${job.openings} candidates for this job`);
      }
    }

    const updatedApplication = Application.create({
      id: application.id,
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
      resumeUrl: application.resumeUrl,
      atsResumeId: application.atsResumeId,
      coverLetter: application.coverLetter,
      status: input.status,
    });

    const savedApplication = await this.applicationRepository.update(updatedApplication);

    if (
      ['SHORTLISTED', 'REJECTED', 'SELECTED'].includes(savedApplication.status) &&
      application.status !== savedApplication.status
    ) {
      const statusMessages = {
        SHORTLISTED: {
          title: 'Application shortlisted',
          message: 'Congratulations! Your application has been shortlisted.',
        },
        REJECTED: {
          title: 'Application update',
          message: 'Your application was not selected for this position.',
        },
        SELECTED: {
          title: 'Congratulations! You are selected',
          message: 'The recruiter has selected you for this position.',
        },
      } as const;

      const notification = statusMessages[savedApplication.status as keyof typeof statusMessages];

      await this.notificationPublisher.publish(randomUUID(), [
        {
          userId: savedApplication.workerId,
          senderId: savedApplication.recruiterId,
          title: notification.title,
          message: notification.message,
          type: 'APPLICATION_STATUS_CHANGED',
          referenceType: 'APPLICATION',
          referenceId: savedApplication.id,
          metadata: {
            status: savedApplication.status,
          },
        },
      ]);
    }

    return savedApplication;
  }
}
