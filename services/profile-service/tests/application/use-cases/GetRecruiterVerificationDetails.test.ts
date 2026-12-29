import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetRecruiterVerificationDetails } from '../../../src/application/use-cases/GetRecruiterVerificationDetails.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';

describe('GetRecruiterVerificationDetails', () => {
  let repository: RecruiterProfileRepository;
  let getRecruiterVerificationDetails: GetRecruiterVerificationDetails;

  const profile = RecruiterProfile.create({
    id: 'profile-1',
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

    getRecruiterVerificationDetails = new GetRecruiterVerificationDetails(repository);
  });

  it('should return recruiter verification details when profile exists', async () => {
    vi.mocked(repository.findById).mockResolvedValue(profile);

    const result = await getRecruiterVerificationDetails.execute('profile-1');

    expect(result).toBe(profile);
    expect(result.id).toBe('profile-1');
    expect(result.companyName).toBe('Tech Solutions');
    expect(repository.findById).toHaveBeenCalledWith('profile-1');
    expect(repository.findById).toHaveBeenCalledOnce();
  });

  it('should throw an error when recruiter profile does not exist', async () => {
    vi.mocked(repository.findById).mockResolvedValue(null);

    await expect(getRecruiterVerificationDetails.execute('profile-1')).rejects.toThrow(
      'Recruiter profile not found'
    );
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findById).mockRejectedValue(new Error('Database connection failed'));

    await expect(getRecruiterVerificationDetails.execute('profile-1')).rejects.toThrow(
      'Database connection failed'
    );
  });

  it('should look up the profile using the supplied profile ID', async () => {
    vi.mocked(repository.findById).mockResolvedValue(profile);

    await getRecruiterVerificationDetails.execute('profile-123');

    expect(repository.findById).toHaveBeenCalledWith('profile-123');
  });
});
