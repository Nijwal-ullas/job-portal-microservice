import type { RecruiterVerificationDocumentType } from '../../domain/entities/RecruiterProfile.js';

export interface RecruiterDocumentUploadResult {
  storageKey: string;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface RecruiterDocumentStorage {
  upload(
    fileBuffer: Buffer,
    userId: string,
    documentType: RecruiterVerificationDocumentType,
    originalName: string
  ): Promise<RecruiterDocumentUploadResult>;

  delete(storageKey: string): Promise<void>;

  generateDownloadUrl(storageKey: string): Promise<string>;
}
