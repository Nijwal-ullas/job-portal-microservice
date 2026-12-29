import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UpdateRecruiterProfile } from '../../../src/application/use-cases/UpdateRecruiterProfile.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';
import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';

describe('UpdateRecruiterProfile', () => {
  let repository: RecruiterProfileRepository;
  let updateRecruiterProfile: UpdateRecruiterProfile;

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
    approvalStatus: 'PENDING',
    companyRegistrationNumber: 'REG-123',
    verificationStatus: 'SUBMITTED',
    verificationDocuments: [
      {
        documentType: 'COMPANY_REGISTRATION',
        storageKey: 'documents/company.pdf',
        originalName: 'company.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        uploadedAt: new Date('2026-01-01'),
      },
    ],
  });

  beforeEach(() => {
    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    updateRecruiterProfile = new UpdateRecruiterProfile(repository);
  });

  it('should update recruiter profile successfully', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterProfile.execute({
      userId: 'recruiter-1',
      companyName: 'Updated Tech Solutions',
      phone: '9123456789',
    });

    expect(result.companyName).toBe('Updated Tech Solutions');
    expect(result.phone).toBe('9123456789');
    expect(repository.update).toHaveBeenCalledOnce();
  });

  it('should reject when recruiter profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        companyName: 'New Company',
      })
    ).rejects.toThrow('Recruiter profile not found');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should preserve existing fields when they are not provided', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterProfile.execute({
      userId: 'recruiter-1',
      companyName: 'Updated Company',
    });

    expect(result.companyName).toBe('Updated Company');
    expect(result.recruiterName).toBe('John');
    expect(result.companyEmail).toBe('john@techsolutions.com');
    expect(result.phone).toBe('9876543210');
    expect(result.website).toBe('https://techsolutions.com');
    expect(result.industry).toBe('IT');
    expect(result.description).toBe('Technology company');
    expect(result.location).toBe('Kerala');
  });

  it('should preserve profile ID and user ID', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterProfile.execute({
      userId: 'recruiter-1',
      companyName: 'Updated Company',
    });

    expect(result.id).toBe('profile-1');
    expect(result.userId).toBe('recruiter-1');
  });

  it('should preserve recruiter approval status', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterProfile.execute({
      userId: 'recruiter-1',
      companyName: 'Updated Company',
    });

    expect(result.approvalStatus).toBe('PENDING');
  });

  it('should preserve company verification information', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);

    const result = await updateRecruiterProfile.execute({
      userId: 'recruiter-1',
      companyName: 'Updated Company',
    });

    expect(result.companyRegistrationNumber).toBe('REG-123');
    expect(result.verificationStatus).toBe('SUBMITTED');
    expect(result.verificationDocuments).toEqual(existingProfile.verificationDocuments);
  });

  it('should reject an empty company name', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        companyName: ' ',
      })
    ).rejects.toThrow('Company name is required');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should reject an empty recruiter name', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        recruiterName: ' ',
      })
    ).rejects.toThrow('Recruiter name is required');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should reject an empty company email', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        companyEmail: ' ',
      })
    ).rejects.toThrow('Company email is required');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository lookup errors', async () => {
    vi.mocked(repository.findByUserId).mockRejectedValue(new Error('Database connection failed'));

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        companyName: 'Updated Company',
      })
    ).rejects.toThrow('Database connection failed');

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should propagate repository update errors', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(
      updateRecruiterProfile.execute({
        userId: 'recruiter-1',
        companyName: 'Updated Company',
      })
    ).rejects.toThrow('Database update failed');
  });
});
