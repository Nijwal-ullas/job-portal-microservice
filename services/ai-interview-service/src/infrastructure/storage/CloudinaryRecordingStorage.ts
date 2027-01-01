import { cloudinary } from './cloudinary.js';
import type {
  RecordingStorage,
  RecordingUploadSignature,
  VerifiedRecordingAsset,
} from '../../domain/repositories/RecordingStorage.js';

export class CloudinaryRecordingStorage implements RecordingStorage {
  createUploadSignature(input: { publicId: string; timestamp: number }): RecordingUploadSignature {
    const paramsToSign = {
      public_id: input.publicId,
      timestamp: input.timestamp,
      type: 'authenticated',
      overwrite: false,
    };

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      process.env.CLOUDINARY_API_SECRET!
    );

    return {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      timestamp: input.timestamp,
      publicId: input.publicId,
      signature,
      resourceType: 'video',
      deliveryType: 'authenticated',
    };
  }

  async verifyUploadedAsset(publicId: string): Promise<VerifiedRecordingAsset> {
    const asset = await cloudinary.api.resource(publicId, {
      resource_type: 'video',
      type: 'authenticated',
    });

    if (!asset.asset_id || !asset.public_id) {
      throw new Error('Cloudinary recording asset verification failed');
    }

    return {
      assetId: asset.asset_id,
      publicId: asset.public_id,
      duration: asset.duration ?? 0,
      bytes: asset.bytes ?? 0,
      format: asset.format ?? '',
    };
  }

  createPlaybackUrl(input: { publicId: string; format: string; expiresAt: number }): string {
    if (!input.publicId.trim() || !input.format.trim()) {
      throw new Error('Valid recording details are required');
    }

    return cloudinary.utils.private_download_url(input.publicId, input.format, {
      resource_type: 'video',
      type: 'authenticated',
      expires_at: input.expiresAt,
      attachment: false,
    });
  }
}
