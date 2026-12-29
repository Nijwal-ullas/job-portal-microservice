import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApplyForJob } from '../src/application/use-cases/ApplyForJob.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';
import type { NotificationPublisher } from '../src/application/interfaces/NotificationPublisher.js';
import type { JobServiceClient } from '../src/application/use-cases/ApplyForJob.js';

describe('ApplyForJob', () => {
  const job = {
    id: 'job-123',
    recruiterId: 'recruiter-123',
    status: 'PUBLISHED',
    openings: 2,
    isArchived: false,
  };

  let applicationRepository: ApplicationRepository;
  let jobServiceClient: { getJobById: ReturnType<typeof vi.fn> };
  let notificationPublisher: NotificationPublisher;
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

    useCase = new ApplyForJob(
      applicationRepository,
      jobServiceClient as unknown as JobServiceClient,
      notificationPublisher
    );
  });

  it('should successfully apply for a published job', async () => {
    const result = await useCase.execute({
      jobId: 'job-123',
      workerId: 'worker-123',
      resumeUrl: 'https://example.com/resume.pdf',
    });

    expect(result).toBeInstanceOf(Application);
    expect(result.jobId).toBe('job-123');
    expect(result.workerId).toBe('worker-123');
    expect(result.recruiterId).toBe('recruiter-123');
    expect(result.status).toBe('PENDING');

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

  it('should reject an application when resume URL is missing', async () => {
    await expect(
      useCase.execute({
        jobId: 'job-123',
        workerId: 'worker-123',
        resumeUrl: '',
      })
    ).rejects.toThrow('Please upload your resume before applying');

    expect(jobServiceClient.getJobById).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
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
        resumeUrl: 'https://example.com/new-resume.pdf',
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
      resumeUrl: 'https://example.com/new-resume.pdf',
    });

    expect(result).toBeInstanceOf(Application);
    expect(result.status).toBe('PENDING');
    expect(result.resumeUrl).toBe('https://example.com/new-resume.pdf');

    expect(applicationRepository.save).toHaveBeenCalledOnce();
    expect(notificationPublisher.publish).toHaveBeenCalledOnce();
  });

  it('should reject application when the job does not exist', async () => {
    jobServiceClient.getJobById.mockResolvedValue(null);

    await expect(
      useCase.execute({
        jobId: 'invalid-job',
        workerId: 'worker-123',
        resumeUrl: 'https://example.com/resume.pdf',
      })
    ).rejects.toThrow('Job not found');

    expect(applicationRepository.findByWorkerAndJob).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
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
        resumeUrl: 'https://example.com/resume.pdf',
      })
    ).rejects.toThrow('This job is no longer accepting applications');

    expect(applicationRepository.findByWorkerAndJob).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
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
          resumeUrl: 'https://example.com/resume.pdf',
        })
      ).rejects.toThrow('This job is not accepting applications');

      expect(applicationRepository.findByWorkerAndJob).not.toHaveBeenCalled();
      expect(applicationRepository.save).not.toHaveBeenCalled();
      expect(notificationPublisher.publish).not.toHaveBeenCalled();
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
        resumeUrl: 'https://example.com/resume.pdf',
      })
    ).rejects.toThrow('No openings available for this job');

    expect(applicationRepository.findByWorkerAndJob).not.toHaveBeenCalled();
    expect(applicationRepository.save).not.toHaveBeenCalled();
    expect(notificationPublisher.publish).not.toHaveBeenCalled();
  });
});
