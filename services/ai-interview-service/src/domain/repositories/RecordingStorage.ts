export interface RecordingUploadSignature {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  publicId: string;
  signature: string;
  resourceType: 'video';
  deliveryType: 'authenticated';
}

export interface VerifiedRecordingAsset {
  assetId: string;
  publicId: string;
  duration: number;
  bytes: number;
  format: string;
}

export interface RecordingStorage {
  createUploadSignature(input: { publicId: string; timestamp: number }): RecordingUploadSignature;

  verifyUploadedAsset(publicId: string): Promise<VerifiedRecordingAsset>;

  createPlaybackUrl(input: { publicId: string; format: string; expiresAt: number }): string;
}
