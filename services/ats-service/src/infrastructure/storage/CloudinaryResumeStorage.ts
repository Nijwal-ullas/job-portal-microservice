import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

import { cloudinary } from './cloudinary.js';
import type { ResumeStorage } from '../../application/interfaces/ResumeStorage.js';

export class CloudinaryResumeStorage implements ResumeStorage {
  async upload(fileBuffer: Buffer, userId: string, originalName: string): Promise<string> {
    const extension = extname(originalName).toLowerCase();
    const uniqueId = randomUUID();

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'job-portal/ats-resumes',
          resource_type: 'raw',
          public_id: `${userId}-${uniqueId}${extension}`,
          overwrite: false,
          timeout: 120000,
        },
        (error, result) => {
          if (error) {
            console.error('ATS Cloudinary upload failed:', error);
            reject(new Error('Unable to store ATS resume'));
            return;
          }

          if (!result?.secure_url) {
            reject(new Error('Cloudinary did not return a resume URL'));
            return;
          }

          resolve(result.secure_url);
        }
      );

      uploadStream.end(fileBuffer);
    });
  }
}
