import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplyForJob } from '../src/application/use-cases/ApplyForJob.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import type { NotificationPublisher } from '../src/application/interfaces/NotificationPublisher.js';
import type { JobServiceClient } from '../src/application/use-cases/ApplyForJob.js';
import type { ProfileServiceClient } from '../src/application/interfaces/ProfileServiceClient.js';

describe('ApplyForJob', () => {
  const job = {
    id: 'job-123',
    recruiterId: 'recruiter-123',
    status: 'PUBLISHED',
    openings: 2,
    isArchived: false,
  };

  const accessToken = 'Bearer test-token';

  let applicationRepository: ApplicationRepository;
  let jobServiceClient: { getJobById: ReturnType<typeof vi.fn> };
  let notificationPublisher: NotificationPublisher;
  let profileServiceClient: ProfileServiceClient;
  let useCase: ApplyForJob;

  beforeEach(() => {
    applicationRepository = {
      save: vi.fn(async (application: Application) => application),
      findByWorkerAndJob: vi.fn(async () => null),
    } as unknown as ApplicationRepository;

    jobServiceClient = {
      getJobById: vi.fn().mockResolvedValue(job),
    };

    notificationPublisher = {
      publish: vi.fn().mockResolvedValue(undefined),
    };

    profileServiceClient = {
      getMyWorkerProfile: vi.fn().mockResolvedValue({
        userId: 'worker-123',
        resumeUrl: 'https://example.com/resume.pdf',
      }),
    };

    useCase = new ApplyForJob(
      applicationRepository,
      jobServiceClient as unknown as JobServiceClient,
      notificationPublisher,
      profileServiceClient
    );
  });

  it('should successfully apply using the worker profile resume', async () => {
    const result = await useCase.execute({
      jobId: 'job-123',
      workerId: 'worker-123',
      accessToken,
    });

    expect(result).toBeInstanceOf(Application);
    expect(result.jobId).toBe('job-123');
    expect(result.workerId).toBe('worker-123');
    expect(result.recruiterId).toBe('recruiter-123');
    expect(result.resumeUrl).toBe('https://example.com/resume.pdf');
    expect(result.status).toBe('PENDING');

    expect(profileServiceClient.getMyWorkerProfile).toHaveBeenCalledWith(accessToken);
    expect(applicationRepository.save).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledWith(
      expect.any(String),
      expect.arrayContaining([
        expect.objectContaining({
          userId: 'worker-123',
          type: 'APPLICATION_SUBMITTED',
        }),
        expect.objectContaining({
          userId: 'recruiter-123',
          type: 'NEW_APPLICATION',
        }),
      ])
    );
  });

  it('should reject when the worker profile has no resume', async () => {
    vi.mocked(profileServiceClient.getMyWorkerProfile).mockResolvedValue({
      userId: 'worker-123',
      resumeUrl: undefined,
    });

    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('Please upload your resume before applying');

    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should reject when the profile belongs to another worker', async () => {
    vi.mocked(profileServiceClient.getMyWorkerProfile).mockResolvedValue({
      userId: 'another-worker',
      resumeUrl: 'https://example.com/resume.pdf',
    });

    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('Worker profile does not match authenticated user');

    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
  });

  it('should reject duplicate active applications', async () => {
    const existingApplication = Application.create({
      id: 'application-123',
      jobId: 'job-123',
      workerId: 'worker-123',
      recruiterId: 'recruiter-123',
      resumeUrl: 'https://example.com/old-resume.pdf',
      status: 'PENDING',
    });

    vi.mocked(applicationRepository.findByWorkerAndJob).mockResolvedValue(existingApplication);

    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('You have already applied for this job');

    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });

  it('should allow reapplication after the previous application was withdrawn', async () => {
    const withdrawnApplication = Application.create({
      id: 'application-old',
      jobId: 'job-123',
      workerId: 'worker-123',
      recruiterId: 'recruiter-123',
      resumeUrl: 'https://example.com/old-resume.pdf',
      status: 'WITHDRAWN',
    });

    vi.mocked(applicationRepository.findByWorkerAndJob).mockResolvedValue(withdrawnApplication);

    const result = await useCase.execute({
      jobId: 'job-123',
      workerId: 'worker-123',
      accessToken,
    });

    expect(result.status).toBe('PENDING');
    expect(result.resumeUrl).toBe('https://example.com/resume.pdf');
    expect(applicationRepository.save).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
  });

  it('should reject application when the job does not exist', async () => {
    jobServiceClient.getJobById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        jobId: 'invalid-job',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('Job not found');

    expect(applicationRepository.save).not.toHaveBeenCalled();
  });

  it('should reject applications for archived jobs', async () => {
    jobServiceClient.getJobById.mockResolvedValue({
      ...job,
      isArchived: true,
    });

    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('This job is no longer accepting applications');

    expect(applicationRepository.save).not.toHaveBeenCalled();
  });

  it.each(['DRAFT', 'CLOSED'])(
    'should reject applications when job status is %s',
    async (status) => {
      jobServiceClient.getJobById.mockResolvedValue({
        ...job,
        status,
      });

      await expect(
        useCase.execute({
          jobId: 'job-123',
          workerId: 'worker-123',
          accessToken,
        })
      ).rejects.toThrow('This job is not accepting applications');

      expect(applicationRepository.save).not.toHaveBeenCalled();
    }
  );

  it('should reject applications when no openings are available', async () => {
    jobServiceClient.getJobById.mockResolvedValue({
      ...job,
      openings: 0,
    });

    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken,
      })
    ).rejects.toThrow('No openings available for this job');

    expect(applicationRepository.save).not.toHaveBeenCalled();
  });

  it('should reject when authentication token is missing', async () => {
    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        accessToken: '',
      })
    ).rejects.toThrow('Authentication token is required');

    expect(profileServiceClient.getMyWorkerProfile).not.toHaveBeenCalled();
    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
  });
});
