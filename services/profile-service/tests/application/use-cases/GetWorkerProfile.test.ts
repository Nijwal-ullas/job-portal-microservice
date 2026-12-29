import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetWorkerProfile } from '../../../src/application/use-cases/GetWorkerProfile.js';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../../src/domain/repositories/WorkerProfileRepository.js';

describe('GetWorkerProfile', () => {
  let repository: WorkerProfileRepository;
  let getWorkerProfile: GetWorkerProfile;

  const existingProfile = WorkerProfile.create({
    id: 'profile-1',
    userId: 'worker-1',
    professionalTitle: 'Full Stack Developer',
    skills: ['React', 'Node.js'],
    experience: 2.5,
    education: 'B.Tech',
    location: 'Kerala',
    bio: 'Software developer',
  });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    getWorkerProfile = new GetWorkerProfile(repository);
  });

  it('should return the worker profile when it exists', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    const result = await getWorkerProfile.execute('worker-1');

    expect(result).toBe(existingProfile);
    expect(result.userId).toBe('worker-1');
    expect(repository.findByUserId).toHaveBeenCalledWith('worker-1');
    expect(repository.findByUserId).toHaveBeenCalledOnce();
  });

  it('should throw an error when the worker profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(getWorkerProfile.execute('worker-1')).rejects.toThrow('Worker profile not found');
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(getWorkerProfile.execute('worker-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
