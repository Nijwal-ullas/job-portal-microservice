import { beforeEach, describe, expect, it, vi } from 'vitest';

import { WithdrawApplication } from '../src/application/use-cases/WithdrawApplication.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';

describe('WithdrawApplication', () => {
  const applicationData = {
    id: 'application-123',
    jobId: 'job-123',
    workerId: 'worker-123',
    recruiterId: 'recruiter-123',
    resumeUrl: 'https://example.com/resume.pdf',
    atsResumeId: 'ats-123',
    coverLetter: 'I am interested in this position.',
    status: 'PENDING' as const,
  };

  let applicationRepository: ApplicationRepository;
  let useCase: WithdrawApplication;

  beforeEach(() => {
    applicationRepository = {
      findById: vi.fn(),
      update: vi.fn(),
    } as unknown as ApplicationRepository;

    useCase = new WithdrawApplication(applicationRepository);
  });

  it('should successfully withdraw an application', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    const result = await useCase.execute({
      applicationId: 'application-123',
      workerId: 'worker-123',
    });

    expect(result).toBeInstanceOf(Application);
    expect(result.status).toBe('WITHDRAWN');
    expect(applicationRepository.findById).toHaveBeenCalledWith('application-123');
    expect(applicationRepository.update).toHaveBeenCalledOnce();
  });

  it('should reject withdrawal when application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: 'invalid-application',
        workerId: 'worker-123',
      })
    ).rejects.toThrow('Application not found');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject withdrawal when another worker tries to withdraw', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        workerId: 'another-worker',
      })
    ).rejects.toThrow('You are not authorized to withdraw this application');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should reject withdrawal when application is already withdrawn', async () => {
    const application = Application.create({
      ...applicationData,
      status: 'WITHDRAWN',
    });

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        workerId: 'worker-123',
      })
    ).rejects.toThrow('Application is already withdrawn');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should preserve application details when withdrawing', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockImplementation(
      async (updatedApplication) => updatedApplication
    );

    const result = await useCase.execute({
      applicationId: 'application-123',
      workerId: 'worker-123',
    });

    expect(result.id).toBe(applicationData.id);
    expect(result.jobId).toBe(applicationData.jobId);
    expect(result.workerId).toBe(applicationData.workerId);
    expect(result.recruiterId).toBe(applicationData.recruiterId);
    expect(result.resumeUrl).toBe(applicationData.resumeUrl);
    expect(result.atsResumeId).toBe(applicationData.atsResumeId);
    expect(result.coverLetter).toBe(applicationData.coverLetter);
    expect(result.status).toBe('WITHDRAWN');
  });

  it('should propagate errors when finding an application fails', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        workerId: 'worker-123',
      })
    ).rejects.toThrow('Database connection failed');

    expect(applicationRepository.update).not.toHaveBeenCalled();
  });

  it('should propagate errors when updating an application fails', async () => {
    const application = Application.create(applicationData);

    vi.mocked(applicationRepository.findById).mockResolvedValue(application);
    vi.mocked(applicationRepository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      useCase.execute({
        applicationId: 'application-123',
        workerId: 'worker-123',
      })
    ).rejects.toThrow('Database update failed');

    expect(applicationRepository.update).toHaveBeenCalledOnce();
  });
});
