import { cloudinary } from './cloudinary.js';
import type { ResumeStorage } from '../../application/services/ResumeStorage.js';

export class CloudinaryResumeStorage implements ResumeStorage {
  async upload(fileBuffer: Buffer, userId: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'job-portal/resumes',
          resource_type: 'raw',
          public_id: `${userId}-resume`,
          overwrite: true,
          invalidate: true,
          timeout: 120000,
        },
        (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            reject(error);
            return;
          }

          if (!result?.secure_url) {
            reject(new Error('Cloudinary did not return a resume URL'));
            return;
          }

          console.log('Resume uploaded to Cloudinary:', result.secure_url);
          resolve(result.secure_url);
        }
      );

      uploadStream.end(fileBuffer);
    });
  }
}
