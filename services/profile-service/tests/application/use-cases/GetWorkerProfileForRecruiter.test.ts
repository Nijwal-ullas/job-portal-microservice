import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetWorkerProfileForRecruiter } from '../../../src/application/use-cases/GetWorkerProfileForRecruiter.js';
import { GetWorkerProfile } from '../../../src/application/use-cases/GetWorkerProfile.js';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';

import type { ApplicantAccessVerifier } from '../../../src/application/interfaces/ApplicantAccessVerifier.js';

describe('GetWorkerProfileForRecruiter', () => {
  let applicantAccessVerifier: {
    canAccessWorkerProfile: ReturnType<typeof vi.fn>;
  };

  let getWorkerProfile: {
    execute: ReturnType<typeof vi.fn>;
  };

  let useCase: GetWorkerProfileForRecruiter;

  const workerProfile = WorkerProfile.create({
    id: 'worker-profile-1',
    userId: 'worker-1',
    professionalTitle: 'Full Stack Developer',
    skills: ['React', 'Node.js', 'TypeScript'],
    experience: 2.5,
    education: 'B.Tech Computer Science',
    location: 'Kerala',
    bio: 'Software developer',
  });

  beforeEach(() => {
    applicantAccessVerifier = {
      canAccessWorkerProfile: vi.fn(),
    };

    getWorkerProfile = {
      execute: vi.fn(),
    };

    useCase = new GetWorkerProfileForRecruiter(
      applicantAccessVerifier as unknown as ApplicantAccessVerifier,
      getWorkerProfile as unknown as GetWorkerProfile
    );
  });

  it('should return the worker profile when recruiter is authorized', async () => {
    applicantAccessVerifier.canAccessWorkerProfile.mockResolvedValue(true);
    getWorkerProfile.execute.mockResolvedValue(workerProfile);

    const result = await useCase.execute('recruiter-1', 'worker-1');

    expect(result).toEqual(workerProfile);

    expect(applicantAccessVerifier.canAccessWorkerProfile).toHaveBeenCalledWith(
      'recruiter-1',
      'worker-1'
    );

    expect(getWorkerProfile.execute).toHaveBeenCalledWith('worker-1');
  });

  it('should return null when recruiter is not authorized', async () => {
    applicantAccessVerifier.canAccessWorkerProfile.mockResolvedValue(false);

    const result = await useCase.execute('recruiter-1', 'worker-1');

    expect(result).toBeNull();
    expect(getWorkerProfile.execute).not.toHaveBeenCalled();
  });

  it('should propagate access verification errors', async () => {
    applicantAccessVerifier.canAccessWorkerProfile.mockRejectedValue(
      new Error('Application Service unavailable')
    );

    await expect(useCase.execute('recruiter-1', 'worker-1')).rejects.toThrow(
      'Application Service unavailable'
    );

    expect(getWorkerProfile.execute).not.toHaveBeenCalled();
  });

  it('should propagate worker profile retrieval errors', async () => {
    applicantAccessVerifier.canAccessWorkerProfile.mockResolvedValue(true);

    getWorkerProfile.execute.mockRejectedValue(new Error('Worker profile not found'));

    await expect(useCase.execute('recruiter-1', 'worker-1')).rejects.toThrow(
      'Worker profile not found'
    );
  });
});
