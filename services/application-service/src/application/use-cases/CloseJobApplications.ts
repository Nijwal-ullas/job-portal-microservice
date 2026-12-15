import { Application } from '../../domain/entities/Application.js';
import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';

interface CloseJobApplicationsInput {
  jobId: string;
  recruiterId: string;
}

export class CloseJobApplications {
  constructor(private readonly applicationRepository: ApplicationRepository) {}

  async execute(input: CloseJobApplicationsInput): Promise<number> {
    if (!input.jobId.trim() || !input.recruiterId.trim()) {
      throw new Error('Job ID and recruiter ID are required');
    }

    const applications = await this.applicationRepository.findByJobId(input.jobId);

    const recruiterApplications = applications.filter(
      (application) => application.recruiterId === input.recruiterId
    );

    if (recruiterApplications.length !== applications.length) {
      throw new Error('Application ownership verification failed');
    }

    const activeStatuses = ['PENDING', 'SHORTLISTED', 'INTERVIEW'];

    const applicationsToReject = recruiterApplications.filter((application) =>
      activeStatuses.includes(application.status)
    );

    for (const application of applicationsToReject) {
      const rejectedApplication = Application.create({
        id: application.id,
        jobId: application.jobId,
        workerId: application.workerId,
        recruiterId: application.recruiterId,
        resumeUrl: application.resumeUrl,
        atsResumeId: application.atsResumeId,
        coverLetter: application.coverLetter,
        status: 'REJECTED',
      });

      await this.applicationRepository.update(rejectedApplication);
    }

    return applicationsToReject.length;
  }
}
