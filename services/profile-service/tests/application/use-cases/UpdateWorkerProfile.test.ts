import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UpdateWorkerProfile } from '../../../src/application/use-cases/UpdateWorkerProfile.js';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../../src/domain/repositories/WorkerProfileRepository.js';

describe('UpdateWorkerProfile', () => {
  let repository: WorkerProfileRepository;
  let updateWorkerProfile: UpdateWorkerProfile;

  const existingProfile = WorkerProfile.create({
    id: 'profile-1',
    userId: 'worker-1',
    professionalTitle: 'Frontend Developer',
    skills: ['React', 'JavaScript'],
    experience: 2,
    education: 'B.Tech',
    location: 'Kerala',
    bio: 'Frontend developer',
  });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    updateWorkerProfile = new UpdateWorkerProfile(repository);
  });

  it('should update the worker profile successfully', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateWorkerProfile.execute({
      userId: 'worker-1',
      professionalTitle: 'Full Stack Developer',
      experience: 3,
    });

    expect(repository.update).toHaveBeenCalledOnce();
    expect(result.professionalTitle).toBe('Full Stack Developer');
    expect(result.experience).toBe(3);
  });

  it('should reject when the worker profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        professionalTitle: 'Backend Developer',
      })
    ).rejects.toThrow('Worker profile not found');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should preserve existing fields when they are not provided', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateWorkerProfile.execute({
      userId: 'worker-1',
      professionalTitle: 'Backend Developer',
    });

    expect(result.professionalTitle).toBe('Backend Developer');
    expect(result.experience).toBe(2);
    expect(result.skills).toEqual(['React', 'JavaScript']);
    expect(result.education).toBe('B.Tech');
    expect(result.location).toBe('Kerala');
    expect(result.bio).toBe('Frontend developer');
  });

  it('should preserve the existing profile ID and user ID', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateWorkerProfile.execute({
      userId: 'worker-1',
      professionalTitle: 'Backend Developer',
    });

    expect(result.id).toBe('profile-1');
    expect(result.userId).toBe('worker-1');
  });

  it('should reject experience greater than 20 years', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        experience: 21,
      })
    ).rejects.toThrow('Experience cannot exceed 20 years');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should reject negative experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        experience: -1,
      })
    ).rejects.toThrow('Experience cannot be negative');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should reject invalid experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        experience: Number.NaN,
      })
    ).rejects.toThrow('Experience must be a valid number');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should accept zero years of experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateWorkerProfile.execute({
      userId: 'worker-1',
      experience: 0,
    });

    expect(result.experience).toBe(0);
  });

  it('should propagate repository lookup errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        experience: 3,
      })
    ).rejects.toThrow('Database connection failed');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      updateWorkerProfile.execute({
        userId: 'worker-1',
        experience: 3,
      })
    ).rejects.toThrow('Database update failed');
  });
});
