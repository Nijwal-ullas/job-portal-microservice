import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VerifyInterviewApplicationAccess } from '../src/application/use-cases/VerifyInterviewApplicationAccess.js';
import { Application } from '../src/domain/entities/Application.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';

describe('VerifyInterviewApplicationAccess', () => {
  let applicationRepository: ApplicationRepository;
  let useCase: VerifyInterviewApplicationAccess;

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

    useCase = new VerifyInterviewApplicationAccess(applicationRepository);
  });

  it('should return the application when the worker owns it', async () => {
    const result = await useCase.execute({
      applicationId: 'application-1',
      workerId: 'worker-1',
    });

    expect(result).toBe(application);
    expect(applicationRepository.findById).toHaveBeenCalledWith('application-1');
  });

  it('should reject an empty application ID', async () => {
    await expect(useCase.execute({ applicationId: '  ', workerId: 'worker-1' })).rejects.toThrow(
      'Application ID and worker ID are required'
    );

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject an empty worker ID', async () => {
    await expect(
      useCase.execute({ applicationId: 'application-1', workerId: '  ' })
    ).rejects.toThrow('Application ID and worker ID are required');

    expect(applicationRepository.findById).not.toHaveBeenCalled();
  });

  it('should reject when the application does not exist', async () => {
    vi.mocked(applicationRepository.findById).mockResolvedValue(null);

    await expect(
      useCase.execute({ applicationId: 'unknown-application', workerId: 'worker-1' })
    ).rejects.toThrow('Application not found or access denied');
  });

  it('should reject when the worker does not own the application', async () => {
    await expect(
      useCase.execute({ applicationId: 'application-1', workerId: 'another-worker' })
    ).rejects.toThrow('Application not found or access denied');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.findById).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({ applicationId: 'application-1', workerId: 'worker-1' })
    ).rejects.toThrow('Database connection failed');
  });
});
