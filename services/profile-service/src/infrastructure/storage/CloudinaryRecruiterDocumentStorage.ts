import { randomUUID } from 'node:crypto';

import { cloudinary } from './cloudinary.js';

import type {
  RecruiterDocumentStorage,
  RecruiterDocumentUploadResult,
} from '../../application/services/RecruiterDocumentStorage.js';

import type { RecruiterVerificationDocumentType } from '../../domain/entities/RecruiterProfile.js';
import type { RecruiterDocumentUrlGenerator } from '../../application/interfaces/RecruiterDocumentUrlGenerator.js';

export class CloudinaryRecruiterDocumentStorage
  implements RecruiterDocumentStorage, RecruiterDocumentUrlGenerator
{
  async upload(
    fileBuffer: Buffer,
    userId: string,
    documentType: RecruiterVerificationDocumentType,
    originalName: string
  ): Promise<RecruiterDocumentUploadResult> {
    const storageKey = `job-portal/recruiter-verification/${userId}/${documentType}-${randomUUID()}`;

    const result = await new Promise<{
      public_id: string;
      bytes: number;
    }>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'raw',
          type: 'authenticated',
          public_id: storageKey,
          overwrite: false,
          timeout: 120000,
          tags: ['recruiter-verification'],
        },
        (error, uploadedFile) => {
          if (error) {
            reject(new Error('Recruiter verification document upload failed'));
            return;
          }

          if (!uploadedFile?.public_id) {
            reject(new Error('Cloudinary did not return a document identifier'));
            return;
          }

          resolve({
            public_id: uploadedFile.public_id,
            bytes: uploadedFile.bytes,
          });
        }
      );

      uploadStream.end(fileBuffer);
    });

    return {
      storageKey: result.public_id,
      originalName,
      mimeType: 'application/pdf',
      size: result.bytes,
      uploadedAt: new Date(),
    };
  }

  async delete(storageKey: string): Promise<void> {
    const result = await cloudinary.uploader.destroy(storageKey, {
      resource_type: 'raw',
      type: 'authenticated',
    });

    if (result.result !== 'ok' && result.result !== 'not found') {
      throw new Error('Unable to delete recruiter verification document');
    }
  }

  async generateDownloadUrl(storageKey: string): Promise<string> {
    if (!storageKey.startsWith('job-portal/recruiter-verification/')) {
      throw new Error('Invalid recruiter verification document');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 5 * 60;

    return cloudinary.utils.private_download_url(storageKey, 'pdf', {
      resource_type: 'raw',
      type: 'authenticated',
      expires_at: expiresAt,
      attachment: true,
    });
  }
}
