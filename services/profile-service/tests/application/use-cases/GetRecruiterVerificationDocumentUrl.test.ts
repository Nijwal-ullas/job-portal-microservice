import { describe, it, expect, vi, beforeEach } from 'vitest';

import { GetRecruiterVerificationDocumentUrl } from '../../../src/application/use-cases/GetRecruiterVerificationDocumentUrl.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';
import type { RecruiterDocumentUrlGenerator } from '../../../src/application/interfaces/RecruiterDocumentUrlGenerator.js';

describe('GetRecruiterVerificationDocumentUrl', () => {
  let repository: RecruiterProfileRepository;

  let documentUrlGenerator: {
    generateDownloadUrl: ReturnType<typeof vi.fn>;
  };

  let getRecruiterVerificationDocumentUrl: GetRecruiterVerificationDocumentUrl;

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
    verificationStatus: 'SUBMITTED',
    verificationDocuments: [
      {
        documentType: 'COMPANY_REGISTRATION',
        storageKey: 'private/recruiter-1/company-registration.pdf',
        originalName: 'company-registration.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        uploadedAt: new Date('2026-01-01'),
      },
      {
        documentType: 'RECRUITER_AUTHORIZATION',
        storageKey: 'private/recruiter-1/authorization.pdf',
        originalName: 'authorization.pdf',
        mimeType: 'application/pdf',
        size: 2048,
        uploadedAt: new Date('2026-01-02'),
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

    documentUrlGenerator = {
      generateDownloadUrl: vi.fn(),
    };

    getRecruiterVerificationDocumentUrl = new GetRecruiterVerificationDocumentUrl(
      repository,
      documentUrlGenerator as unknown as RecruiterDocumentUrlGenerator
    );
  });

  it('should return a download URL for an existing document', async () => {
    vi.mocked(repository.findById).mockResolvedValue(profile);

    documentUrlGenerator.generateDownloadUrl.mockResolvedValue(
      'https://storage.example.com/download/document'
    );

    const result = await getRecruiterVerificationDocumentUrl.execute(
      'profile-1',
      'COMPANY_REGISTRATION'
    );

    expect(result).toBe('https://storage.example.com/download/document');

    expect(documentUrlGenerator.generateDownloadUrl).toHaveBeenCalledWith(
      'private/recruiter-1/company-registration.pdf'
    );
  });

  it('should throw an error when recruiter profile does not exist', async () => {
    vi.mocked(repository.findById).mockResolvedValue(null);

    await expect(
      getRecruiterVerificationDocumentUrl.execute('profile-1', 'COMPANY_REGISTRATION')
    ).rejects.toThrow('Recruiter profile not found');

    expect(documentUrlGenerator.generateDownloadUrl).not.toHaveBeenCalled();
  });

  it('should throw an error when verification document does not exist', async () => {
    const profileWithoutDocuments = RecruiterProfile.create({
      id: 'profile-2',
      userId: 'recruiter-2',
      companyName: 'Another Company',
      recruiterName: 'Jane',
      companyEmail: 'jane@example.com',
      phone: '9876543210',
      industry: 'IT',
      description: 'Software company',
      location: 'Kerala',
      approvalStatus: 'PENDING',
    });

    vi.mocked(repository.findById).mockResolvedValue(profileWithoutDocuments);

    await expect(
      getRecruiterVerificationDocumentUrl.execute('profile-2', 'COMPANY_REGISTRATION')
    ).rejects.toThrow('Verification document not found');

    expect(documentUrlGenerator.generateDownloadUrl).not.toHaveBeenCalled();
  });

  it('should select the correct document based on document type', async () => {
    vi.mocked(repository.findById).mockResolvedValue(profile);

    documentUrlGenerator.generateDownloadUrl.mockResolvedValue(
      'https://storage.example.com/authorization'
    );

    await getRecruiterVerificationDocumentUrl.execute('profile-1', 'RECRUITER_AUTHORIZATION');

    expect(documentUrlGenerator.generateDownloadUrl).toHaveBeenCalledWith(
      'private/recruiter-1/authorization.pdf'
    );
  });

  it('should propagate repository errors', async () => {
    vi.mocked(repository.findById).mockRejectedValue(new Error('Database connection failed'));

    await expect(
      getRecruiterVerificationDocumentUrl.execute('profile-1', 'COMPANY_REGISTRATION')
    ).rejects.toThrow('Database connection failed');

    expect(documentUrlGenerator.generateDownloadUrl).not.toHaveBeenCalled();
  });

  it('should propagate document storage errors', async () => {
    vi.mocked(repository.findById).mockResolvedValue(profile);

    documentUrlGenerator.generateDownloadUrl.mockRejectedValue(
      new Error('Storage service unavailable')
    );

    await expect(
      getRecruiterVerificationDocumentUrl.execute('profile-1', 'COMPANY_REGISTRATION')
    ).rejects.toThrow('Storage service unavailable');
  });
});
