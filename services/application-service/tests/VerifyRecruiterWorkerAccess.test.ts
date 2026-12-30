import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VerifyRecruiterWorkerAccess } from '../src/application/use-cases/VerifyRecruiterWorkerAccess.js';
import type { ApplicationRepository } from '../src/domain/repositories/ApplicationRepository.js';

describe('VerifyRecruiterWorkerAccess', () => {
  let applicationRepository: ApplicationRepository;
  let useCase: VerifyRecruiterWorkerAccess;

  beforeEach(() => {
    applicationRepository = {
      existsByRecruiterAndWorker: vi.fn().mockResolvedValue(true),
    } as unknown as ApplicationRepository;

    useCase = new VerifyRecruiterWorkerAccess(applicationRepository);
  });

  it('should allow access when the worker has applied to the recruiter', async () => {
    await expect(
      useCase.execute({
        recruiterId: 'recruiter-1',
        workerId: 'worker-1',
      })
    ).resolves.toBeUndefined();

    expect(applicationRepository.existsByRecruiterAndWorker).toHaveBeenCalledWith(
      'recruiter-1',
      'worker-1'
    );
  });

  it('should reject an empty recruiter ID', async () => {
    await expect(useCase.execute({ recruiterId: '  ', workerId: 'worker-1' })).rejects.toThrow(
      'Recruiter ID and worker ID are required'
    );

    expect(applicationRepository.existsByRecruiterAndWorker).not.toHaveBeenCalled();
  });

  it('should reject an empty worker ID', async () => {
    await expect(useCase.execute({ recruiterId: 'recruiter-1', workerId: '  ' })).rejects.toThrow(
      'Recruiter ID and worker ID are required'
    );

    expect(applicationRepository.existsByRecruiterAndWorker).not.toHaveBeenCalled();
  });

  it('should reject when no application exists', async () => {
    vi.mocked(applicationRepository.existsByRecruiterAndWorker).mockResolvedValue(false);

    await expect(
      useCase.execute({
        recruiterId: 'recruiter-1',
        workerId: 'worker-1',
      })
    ).rejects.toThrow('No application found for this worker and recruiter');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(applicationRepository.existsByRecruiterAndWorker).mockRejectedValue(
      new Error('Database connection failed')
    );

    await expect(
      useCase.execute({
        recruiterId: 'recruiter-1',
        workerId: 'worker-1',
      })
    ).rejects.toThrow('Database connection failed');
  });
});
