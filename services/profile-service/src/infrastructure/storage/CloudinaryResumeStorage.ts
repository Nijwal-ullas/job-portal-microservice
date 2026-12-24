import { randomUUID } from 'node:crypto';

import { cloudinary } from './cloudinary.js';
import type { ResumeStorage } from '../../application/services/ResumeStorage.js';

const getResumeExtension = (fileBuffer: Buffer): string => {
  if (fileBuffer.subarray(0, 5).toString() === '%PDF-') {
    return '.pdf';
  }

  if (
    fileBuffer.length >= 4 &&
    fileBuffer[0] === 0x50 &&
    fileBuffer[1] === 0x4b &&
    ((fileBuffer[2] === 0x03 && fileBuffer[3] === 0x04) ||
      (fileBuffer[2] === 0x05 && fileBuffer[3] === 0x06) ||
      (fileBuffer[2] === 0x07 && fileBuffer[3] === 0x08))
  ) {
    return '.docx';
  }

  throw new Error('Only PDF and DOCX resumes are supported.');
};

export class CloudinaryResumeStorage implements ResumeStorage {
  async upload(fileBuffer: Buffer, userId: string): Promise<string> {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new Error('Resume file is empty.');
    }

    const extension = getResumeExtension(fileBuffer);
    const uniqueId = randomUUID();

    const publicId = `${userId}-${uniqueId}-resume${extension}`;

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'job-portal/resumes',
          resource_type: 'raw',
          public_id: publicId,
          overwrite: false,
          timeout: 120000,
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary resume upload error:', error);

            reject(new Error('Unable to upload resume.'));
            return;
          }

          if (!result?.secure_url) {
            reject(new Error('Cloudinary did not return a resume URL.'));
            return;
          }

          resolve(result.secure_url);
        }
      );

      uploadStream.end(fileBuffer);
    });
  }
}
