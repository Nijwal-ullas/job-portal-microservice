import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetAllRecruiterProfiles } from '../../../src/application/use-cases/GetAllRecruiterProfiles.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';

describe('GetAllRecruiterProfiles', () => {
  let repository: RecruiterProfileRepository;
  let getAllRecruiterProfiles: GetAllRecruiterProfiles;

  const createProfile = (id: string, userId: string, companyName: string) =>
    RecruiterProfile.create({
      id,
      userId,
      companyName,
      recruiterName: 'John',
      companyEmail: `${userId}@example.com`,
      phone: '9876543210',
      website: 'https://example.com',
      industry: 'IT',
      description: 'Technology company',
      location: 'Kerala',
      approvalStatus: 'PENDING',
    });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    getAllRecruiterProfiles = new GetAllRecruiterProfiles(repository);
  });

  it('should return all recruiter profiles', async () => {
    const profiles = [
      createProfile('profile-1', 'recruiter-1', 'Tech Solutions'),
      createProfile('profile-2', 'recruiter-2', 'Software Solutions'),
    ];

    vi.mocked(repository.findAll).mockResolvedValue(profiles);

    const result = await getAllRecruiterProfiles.execute();

    expect(result).toEqual(profiles);
    expect(result).toHaveLength(2);
    expect(repository.findAll).toHaveBeenCalledOnce();
  });

  it('should return an empty array when no recruiter profiles exist', async () => {
    vi.mocked(repository.findAll).mockResolvedValue([]);

    const result = await getAllRecruiterProfiles.execute();

    expect(result).toEqual([]);
    expect(repository.findAll).toHaveBeenCalledOnce();
  });

  it('should return a single recruiter profile', async () => {
    const profile = createProfile('profile-1', 'recruiter-1', 'Tech Solutions');

    vi.mocked(repository.findAll).mockResolvedValue([profile]);

    const result = await getAllRecruiterProfiles.execute();

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(profile);
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findAll).mockRejectedValue(new Error('Database connection failed'));

    await expect(getAllRecruiterProfiles.execute()).rejects.toThrow('Database connection failed');
  });
});
