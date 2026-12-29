import { describe, it, expect, vi, beforeEach } from 'vitest';

import { CreateWorkerProfile } from '../../../src/application/use-cases/CreateWorkerProfile.js';
import { WorkerProfile } from '../../../src/domain/entities/WorkerProfile.js';
import type { WorkerProfileRepository } from '../../../src/domain/repositories/WorkerProfileRepository.js';

describe('CreateWorkerProfile', () => {
  let repository: WorkerProfileRepository;
  let createWorkerProfile: CreateWorkerProfile;

  const input = {
    userId: 'worker-1',
    professionalTitle: 'Full Stack Developer',
    skills: ['React', 'Node.js'],
    experience: 2.5,
    education: 'B.Tech',
    location: 'Kerala',
    bio: 'Software developer',
  };

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    createWorkerProfile = new CreateWorkerProfile(repository);
  });

  it('should create and save a worker profile', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);

    const result = await createWorkerProfile.execute(input);

    expect(repository.findByUserId).toHaveBeenCalledWith('worker-1');
    expect(repository.save).toHaveBeenCalledOnce();
    expect(result).toBeInstanceOf(WorkerProfile);
    expect(result.userId).toBe('worker-1');
    expect(result.experience).toBe(2.5);
  });

  it('should reject if a worker profile already exists', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(
      WorkerProfile.create({
        id: 'profile-1',
        ...input,
      })
    );

    await expect(createWorkerProfile.execute(input)).rejects.toThrow(
      'Worker profile already exists'
    );

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should reject experience greater than 20 years', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      createWorkerProfile.execute({
        ...input,
        experience: 21,
      })
    ).rejects.toThrow('Experience cannot exceed 20 years');

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should reject negative experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      createWorkerProfile.execute({
        ...input,
        experience: -1,
      })
    ).rejects.toThrow('Experience cannot be negative');

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should reject invalid experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      createWorkerProfile.execute({
        ...input,
        experience: Number.NaN,
      })
    ).rejects.toThrow('Experience must be a valid number');

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should accept zero years of experience', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockImplementation(async (profile) => profile);

    const result = await createWorkerProfile.execute({
      ...input,
      experience: 0,
    });

    expect(result.experience).toBe(0);
  });

  it('should propagate repository lookup errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(createWorkerProfile.execute(input)).rejects.toThrow('Database connection failed');

    expect(repository.save).not.toHaveBeenCalled();
  });

  it('should propagate repository save errors', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);
    vi.mocked(repository.save).mockRejectedValue(new Error('Database save failed'));

    await expect(createWorkerProfile.execute(input)).rejects.toThrow('Database save failed');
  });
});
