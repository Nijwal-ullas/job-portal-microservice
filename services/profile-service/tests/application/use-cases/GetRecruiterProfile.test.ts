import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetRecruiterProfile } from '../../../src/application/use-cases/GetRecruiterProfile.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';

describe('GetRecruiterProfile', () => {
  let repository: RecruiterProfileRepository;
  let getRecruiterProfile: GetRecruiterProfile;

  const existingProfile = RecruiterProfile.create({
    id: 'recruiter-profile-1',
    userId: 'recruiter-1',
    companyName: 'Tech Solutions',
    recruiterName: 'John',
    companyEmail: 'john@techsolutions.com',
    phone: '9876543210',
    website: 'https://techsolutions.com',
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

    getRecruiterProfile = new GetRecruiterProfile(repository);
  });

  it('should return the recruiter profile when it exists', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    const result = await getRecruiterProfile.execute('recruiter-1');

    expect(result).toBe(existingProfile);
    expect(result.userId).toBe('recruiter-1');
    expect(repository.findByUserId).toHaveBeenCalledWith('recruiter-1');
    expect(repository.findByUserId).toHaveBeenCalledOnce();
  });

  it('should throw an error when the recruiter profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(getRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Recruiter profile not found'
    );
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(getRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Database connection failed'
    );
  });
});
