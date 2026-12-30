import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VerifyMessageApplicationAccess } from '../src/application/use-cases/VerifyMessageApplicationAccess.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';

describe('VerifyMessageApplicationAccess', () => {
  let applicationRepository: ApplicationRepository;
  let useCase: VerifyMessageApplicationAccess;

  const application = Application.create({
    id: 'application-1',
    jobId: 'job-1',
    workerId: 'worker-1',
    recruiterId: 'recruiter-1',
    resumeUrl: 'https://example.com/resume.pdf',
    status: 'PENDING',
  });

  beforeEach(() => {
    applicationRepository = {
      findById: vi.fn().mockResolvedValue(application),
    } as unknown as ApplicationRepository;

    useCase = new VerifyMessageApplicationAccess(applicationRepository);
  });

  it('should allow the worker who owns the application', async () => {
    const result = await useCase.execute({
      applicationId: 'application-1',
      userId: 'worker-1',
    });

    expect(result).toBe(application);
  });

  it('should allow the recruiter who owns the application', async () => {
    const result = await useCase.execute({
      applicationId: 'application-1',
      userId: 'recruiter-1',
    });

    expect(result).toBe(application);
  });

  it('should reject missing application ID', async () => {
    await expect(useCase.execute({ applicationId: ' ', userId: 'worker-1' })).rejects.toThrow(
      'Application ID and user ID are required'
    );

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject missing user ID', async () => {
    await expect(useCase.execute({ applicationId: 'application-1', userId: ' ' })).rejects.toThrow(
      'Application ID and user ID are required'
    );

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when the application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({
        applicationId: 'unknown-application',
        userId: 'worker-1',
      })
    ).rejects.toThrow('Application not found');
  });

  it('should reject a user who is not an application participant', async () => {
    await expect(
      useCase.execute({
        applicationId: 'application-1',
        userId: 'another-user',
      })
    ).rejects.toThrow('You are not a participant in this application');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({
        applicationId: 'application-1',
        userId: 'worker-1',
      })
    ).rejects.toThrow('Database connection failed');
  });
});
