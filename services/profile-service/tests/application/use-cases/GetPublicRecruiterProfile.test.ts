import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetPublicRecruiterProfile } from '../../../src/application/use-cases/GetPublicRecruiterProfile.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';

describe('GetPublicRecruiterProfile', () => {
  let repository: RecruiterProfileRepository;
  let getPublicRecruiterProfile: GetPublicRecruiterProfile;

  const existingProfile = RecruiterProfile.create({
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
    approvalStatus: 'APPROVED',
  });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    getPublicRecruiterProfile = new GetPublicRecruiterProfile(repository);
  });

  it('should return public recruiter information', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    const result = await getPublicRecruiterProfile.execute('recruiter-1');

    expect(result).toEqual({
      userId: 'recruiter-1',
      companyName: 'Tech Solutions',
      industry: 'IT',
      description: 'Technology company',
      location: 'Kerala',
      website: 'https://techsolutions.com',
    });
  });

  it('should not expose private recruiter information', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    const result = await getPublicRecruiterProfile.execute('recruiter-1');

    expect(result).not.toHaveProperty('phone');
    expect(result).not.toHaveProperty('companyEmail');
    expect(result).not.toHaveProperty('approvalStatus');
    expect(result).not.toHaveProperty('verificationDocuments');
  });

  it('should reject an empty recruiter ID', async () => {
    await expect(getPublicRecruiterProfile.execute(' ')).rejects.toThrow(
      'Recruiter ID is required'
    );

    expect(repository.findByUserId).not.toHaveBeenCalled();
  });

  it('should reject when recruiter profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(getPublicRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Recruiter profile not found'
    );
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(getPublicRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Database connection failed'
    );
  });

  it('should reject a pending recruiter profile', async () => {
    const pendingProfile = RecruiterProfile.create({
      id: 'profile-2',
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

    vi.mocked(repository.findByUserId).mockResolvedValue(pendingProfile);

    await expect(getPublicRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Recruiter profile is not publicly available'
    );
  });

  it('should reject a rejected recruiter profile', async () => {
    const rejectedProfile = RecruiterProfile.create({
      id: 'profile-3',
      userId: 'recruiter-1',
      companyName: 'Tech Solutions',
      recruiterName: 'John',
      companyEmail: 'john@techsolutions.com',
      phone: '9876543210',
      website: 'https://techsolutions.com',
      industry: 'IT',
      description: 'Technology company',
      location: 'Kerala',
      approvalStatus: 'REJECTED',
    });

    vi.mocked(repository.findByUserId).mockResolvedValue(rejectedProfile);

    await expect(getPublicRecruiterProfile.execute('recruiter-1')).rejects.toThrow(
      'Recruiter profile is not publicly available'
    );
  });
});
