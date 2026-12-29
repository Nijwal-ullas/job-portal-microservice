import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ChangeApplicationStatus } from '../src/application/use-cases/ChangeApplicationStatus.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import type { JobServiceClient } from '../src/application/use-cases/ApplyForJob.js';
import type { NotificationPublisher } from '../src/application/interfaces/NotificationPublisher.js';

describe('ChangeApplicationStatus', () => {
  const applicationData = {
    id: 'application-123',
    jobId: 'job-123',
    workerId: 'worker-123',
    recruiterId: 'recruiter-123',
    resumeUrl: 'https://example.com/resume.pdf',
    status: 'PENDING' as const,
  };

  const job = {
    id: 'job-123',
    recruiterId: 'recruiter-123',
    status: 'PUBLISHED',
    openings: 2,
    isArchived: false,
  };

  let applicationRepository: ApplicationRepository;
  let jobServiceClient: JobServiceClient;
  let notificationPublisher: NotificationPublisher;
  let useCase: ChangeApplicationStatus;

  beforeEach(() => {
    applicationRepository = {
      findById: vi.fn(),
      findByJobId: vi.fn(),
      update: vi.fn(),
    } as unknown as ApplicationRepository;

    jobServiceClient = {
      getJobById: vi.fn().mockResolvedValue(job),
    };

    notificationPublisher = {
      publish: vi.fn().mockResolvedValue(undefined),
    };

    useCase = new ChangeApplicationStatus(
      applicationRepository,
      jobServiceClient,
      notificationPublisher
    );
  });

  it.each(['SHORTLISTED', 'REJECTED', 'INTERVIEW', 'SELECTED'] as const)(
    'should successfully change application status to %s',
    async (status) => {
      const application = Application.create(applicationData);

      vi.mocked(applicationRepository.findById).mockResolvedValue(application);
      vi.mocked(applicationRepository.findByJobId).mockResolvedValue([application]);
      vi.mocked(applicationRepository.update).mockImplementation(
        async (updatedApplication) => updatedApplication
      );

      const result = await useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status,
      });

      expect(result.status).toBe(status);
      expect(applicationRepository.update).toHaveBeenCalledOnce();
    }
  );

  it('should reject an invalid application status', async () => {
    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'PENDING',
      })
    ).rejects.toThrow('Invalid application status');

    expect(applicationRepository.findById).not.toHaveBeenCalled();
    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Application not found');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when another recruiter tries to update the application', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'another-recruiter',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('You are not authorized to update this application');

    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when application is withdrawn', async () => {
    const application = Application.create({
      ...applicationData,
      status: 'WITHDRAWN',
    });

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Cannot update a withdrawn application');

    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when job does not exist', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(jobServiceClient.getJobById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Job not found');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when job belongs to another recruiter', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(jobServiceClient.getJobById).mockResolvedValue({
      ...job,
      recruiterId: 'another-recruiter',
    });

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('You are not authorized to update applicants for this job');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject when job is archived', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(jobServiceClient.getJobById).mockResolvedValue({
      ...job,
      isArchived: true,
    });

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Cannot update applications for an archived job');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject selection when maximum openings are already filled', async () => {
    const application = Application.create(applicationData);

    const selectedApplications = [
      Application.create({
        ...applicationData,
        id: 'application-456',
        workerId: 'worker-456',
        status: 'SELECTED',
      }),
      Application.create({
        ...applicationData,
        id: 'application-789',
        workerId: 'worker-789',
        status: 'SELECTED',
      }),
      application,
    ];

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.findByJobId).mockResolvedValue(selectedApplications);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SELECTED',
      })
    ).rejects.toThrow('You can select a maximum of 2 candidates for this job');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should not count an already selected application twice', async () => {
    const application = Application.create({
      ...applicationData,
      status: 'SELECTED',
    });

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.findByJobId).mockResolvedValue([application]);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    const result = await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'SELECTED',
    });

    expect(result.status).toBe('SELECTED');
    expect(applicationRepository.findByJobId).not.toHaveBeenCalled();
  });

  it('should send notification when application is shortlisted', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'SHORTLISTED',
    });

    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledWith(expect.any(String), [
      expect.objectContaining({
        userId: 'worker-123',
        type: 'APPLICATION_STATUS_CHANGED',
        metadata: { status: 'SHORTLISTED' },
      }),
    ]);
  });

  it('should send notification when application is rejected', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'REJECTED',
    });

    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
  });

  it('should send notification when application is selected', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.findByJobId).mockResolvedValue([application]);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'SELECTED',
    });

    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
  });

  it('should not send notification when status changes to INTERVIEW', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'INTERVIEW',
    });

    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should not send duplicate notification when status does not change', async () => {
    const application = Application.create({
      ...applicationData,
      status: 'SHORTLISTED',
    });

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    await useCase.execute({
      applicationId: 'application-123',
      recruiterId: 'recruiter-123',
      status: 'SHORTLISTED',
    });

    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should propagate errors when application lookup fails', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Database connection failed');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate errors when job service fails', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(jobServiceClient.getJobById).mockRejectedValue(new Error('Job service unavailable'));

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Job service unavailable');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate errors when application update fails', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        recruiterId: 'recruiter-123',
        status: 'SHORTLISTED',
      })
    ).rejects.toThrow('Database update failed');

    expect(applicationRepository.update).toHaveBeenCalledOnce();
  });
});
