import type { ApplicationStatus } from '../../domain/entities/Application.js';
import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import type { JobServiceClient } from './ApplyForJob.js';

interface ChangeApplicationStatusInput {
  applicationId: string;
  recruiterId: string;
  status: ApplicationStatus;
}

export class ChangeApplicationStatus {
  constructor(
    private readonly applicationRepository: ApplicationRepository,
    private readonly jobServiceClient: JobServiceClient
  ) {}

  async execute(input: ChangeApplicationStatusInput): Promise<Application> {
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

    if (job.status !== 'PUBLISHED') {
      throw new Error('Applications cannot be updated for a closed or unpublished job');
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

    return await this.applicationRepository.update(updatedApplication);
  }
}
