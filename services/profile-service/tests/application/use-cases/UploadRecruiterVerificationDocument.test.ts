import { describe, it, expect, vi, beforeEach } from 'vitest';

import { UploadRecruiterVerificationDocument } from '../../../src/application/use-cases/UploadRecruiterVerificationDocument.js';
import { RecruiterProfile } from '../../../src/domain/entities/RecruiterProfile.js';

import type { RecruiterProfileRepository } from '../../../src/domain/repositories/RecruiterProfileRepository.js';
import type { RecruiterDocumentStorage } from '../../../src/application/services/RecruiterDocumentStorage.js';

describe('UploadRecruiterVerificationDocument', () => {
  let repository: RecruiterProfileRepository;
  let documentStorage: RecruiterDocumentStorage;
  let uploadRecruiterVerificationDocument: UploadRecruiterVerificationDocument;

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
    verificationStatus: 'NOT_SUBMITTED',
    verificationDocuments: [],
  });

  const pdfBuffer = Buffer.from('%PDF-1.4 test PDF content');

  const uploadedDocument = {
    storageKey: 'documents/company-registration.pdf',
    originalName: 'company-registration.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    uploadedAt: new Date('2026-01-01'),
  };

  const createInput = (
    overrides: Partial<{
      userId: string;
      documentType: 'COMPANY_REGISTRATION' | 'RECRUITER_AUTHORIZATION';
      fileBuffer: Buffer;
      originalName: string;
      mimeType: string;
      size: number;
    }> = {}
  ) => ({
    userId: 'recruiter-1',
    documentType: 'COMPANY_REGISTRATION' as const,
    fileBuffer: pdfBuffer,
    originalName: 'company-registration.pdf',
    mimeType: 'application/pdf',
    size: 1024,
    ...overrides,
  });

  beforeEach(() => {
    vi.restoreAllMocks();

    repository = {
      save: vi.fn(),
      findByUserId: vi.fn(),
      findById: vi.fn(),
      findAll: vi.fn(),
      update: vi.fn(),
    };

    documentStorage = {
      upload: vi.fn().mockResolvedValue(uploadedDocument),
      delete: vi.fn().mockResolvedValue(undefined),
      generateDownloadUrl: vi.fn(),
    };

    uploadRecruiterVerificationDocument = new UploadRecruiterVerificationDocument(
      repository,
      documentStorage
    );

    vi.mocked(repository.findByUserId).mockResolvedValue(existingProfile);
    vi.mocked(repository.update).mockImplementation(async (profile) => profile);
  });

  it('should upload company registration document successfully', async () => {
    const result = await uploadRecruiterVerificationDocument.execute(createInput());

    expect(documentStorage.upload).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledOnce();

    expect(result.verificationDocuments).toHaveLength(1);
    expect(result.verificationDocuments[0]).toMatchObject({
      documentType: 'COMPANY_REGISTRATION',
      storageKey: uploadedDocument.storageKey,
      originalName: uploadedDocument.originalName,
      mimeType: uploadedDocument.mimeType,
      size: uploadedDocument.size,
    });

    expect(result.verificationStatus).toBe('NOT_SUBMITTED');
  });

  it('should upload recruiter authorization document successfully', async () => {
    const result = await uploadRecruiterVerificationDocument.execute(
      createInput({
        documentType: 'RECRUITER_AUTHORIZATION',
        originalName: 'recruiter-authorization.pdf',
      })
    );

    expect(documentStorage.upload).toHaveBeenCalledOnce();
    expect(repository.update).toHaveBeenCalledOnce();

    expect(result.verificationDocuments).toHaveLength(1);
    expect(result.verificationDocuments[0].documentType).toBe('RECRUITER_AUTHORIZATION');
  });

  it('should set verification status to SUBMITTED when both documents exist', async () => {
    const profileWithCompanyDocument = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: existingProfile.approvalStatus,
      companyRegistrationNumber: existingProfile.companyRegistrationNumber,
      verificationStatus: 'NOT_SUBMITTED',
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

    vi.mocked(repository.findByUserId).mockResolvedValue(profileWithCompanyDocument);

    const result = await uploadRecruiterVerificationDocument.execute(
      createInput({
        documentType: 'RECRUITER_AUTHORIZATION',
        originalName: 'authorization.pdf',
      })
    );

    expect(result.verificationDocuments).toHaveLength(2);
    expect(result.verificationStatus).toBe('SUBMITTED');
  });

  it('should throw an error when recruiter profile does not exist', async () => {
    vi.mocked(repository.findByUserId).mockResolvedValue(null);

    await expect(uploadRecruiterVerificationDocument.execute(createInput())).rejects.toThrow(
      'Recruiter profile not found'
    );

    expect(documentStorage.upload).not.toHaveBeenCalled();
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should reject an empty file', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(createInput({ fileBuffer: Buffer.alloc(0) }))
    ).rejects.toThrow('Please select a document');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should reject files larger than 5 MB', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(createInput({ size: 5 * 1024 * 1024 + 1 }))
    ).rejects.toThrow('Document size must not exceed 5 MB');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should reject non-PDF MIME types', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(createInput({ mimeType: 'image/png' }))
    ).rejects.toThrow('Only PDF documents are allowed');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should reject filenames without PDF extension', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(
        createInput({ originalName: 'company-document.docx' })
      )
    ).rejects.toThrow('Document must have a PDF extension');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should reject invalid PDF signatures', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(
        createInput({
          fileBuffer: Buffer.from('This is not a PDF document'),
        })
      )
    ).rejects.toThrow('Invalid PDF document');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should reject invalid verification document types', async () => {
    await expect(
      uploadRecruiterVerificationDocument.execute(
        createInput({
          documentType: 'INVALID_TYPE' as 'COMPANY_REGISTRATION',
        })
      )
    ).rejects.toThrow('Invalid verification document type');

    expect(documentStorage.upload).not.toHaveBeenCalled();
  });

  it('should replace an existing document of the same type', async () => {
    const profileWithExistingDocument = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: existingProfile.approvalStatus,
      verificationStatus: 'NOT_SUBMITTED',
      verificationDocuments: [
        {
          documentType: 'COMPANY_REGISTRATION',
          storageKey: 'documents/old-company.pdf',
          originalName: 'old-company.pdf',
          mimeType: 'application/pdf',
          size: 512,
          uploadedAt: new Date('2025-01-01'),
        },
      ],
    });

    vi.mocked(repository.findByUserId).mockResolvedValue(profileWithExistingDocument);

    const result = await uploadRecruiterVerificationDocument.execute(createInput());

    expect(result.verificationDocuments).toHaveLength(1);
    expect(result.verificationDocuments[0].storageKey).toBe(uploadedDocument.storageKey);

    expect(documentStorage.delete).toHaveBeenCalledWith('documents/old-company.pdf');
  });

  it('should preserve UNDER_REVIEW status when both documents are not present', async () => {
    const underReviewProfile = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: existingProfile.approvalStatus,
      verificationStatus: 'UNDER_REVIEW',
      verificationDocuments: [],
    });

    vi.mocked(repository.findByUserId).mockResolvedValue(underReviewProfile);

    const result = await uploadRecruiterVerificationDocument.execute(createInput());

    expect(result.verificationStatus).toBe('UNDER_REVIEW');
  });

  it('should propagate upload storage errors', async () => {
    vi.mocked(documentStorage.upload).mockRejectedValue(new Error('Storage upload failed'));

    await expect(uploadRecruiterVerificationDocument.execute(createInput())).rejects.toThrow(
      'Storage upload failed'
    );

    expect(repository.update).not.toHaveBeenCalled();
  });

  it('should clean up uploaded document when database update fails', async () => {
    vi.mocked(repository.update).mockRejectedValue(new Error('Database update failed'));

    await expect(uploadRecruiterVerificationDocument.execute(createInput())).rejects.toThrow(
      'Database update failed'
    );

    expect(documentStorage.delete).toHaveBeenCalledWith(uploadedDocument.storageKey);
  });

  it('should preserve successful update when old document deletion fails', async () => {
    const profileWithExistingDocument = RecruiterProfile.create({
      id: existingProfile.id,
      userId: existingProfile.userId,
      companyName: existingProfile.companyName,
      recruiterName: existingProfile.recruiterName,
      companyEmail: existingProfile.companyEmail,
      phone: existingProfile.phone,
      website: existingProfile.website,
      industry: existingProfile.industry,
      description: existingProfile.description,
      location: existingProfile.location,
      approvalStatus: existingProfile.approvalStatus,
      verificationStatus: 'NOT_SUBMITTED',
      verificationDocuments: [
        {
          documentType: 'COMPANY_REGISTRATION',
          storageKey: 'documents/old-company.pdf',
          originalName: 'old-company.pdf',
          mimeType: 'application/pdf',
          size: 512,
          uploadedAt: new Date('2025-01-01'),
        },
      ],
    });

    vi.mocked(repository.findByUserId).mockResolvedValue(profileWithExistingDocument);

    vi.mocked(documentStorage.delete).mockRejectedValue(new Error('Old document deletion failed'));

    const result = await uploadRecruiterVerificationDocument.execute(createInput());

    expect(result.verificationDocuments).toHaveLength(1);
    expect(result.verificationDocuments[0].storageKey).toBe(uploadedDocument.storageKey);
    expect(repository.update).toHaveBeenCalledOnce();
  });
});
