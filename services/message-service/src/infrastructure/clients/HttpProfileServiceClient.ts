import type { RecruiterProfileReader } from '../../application/interfaces/RecruiterProfileReader.js';
export interface RecruiterProfileDetails {
  userId: string;
  recruiterName: string;
  companyName: string;
}

interface RecruiterProfileResponse {
  success: boolean;
  data?: RecruiterProfileDetails;
}

export class HttpProfileServiceClient implements RecruiterProfileReader {
  async getRecruiterByUserId(userId: string): Promise<RecruiterProfileDetails | null> {
    const baseUrl = process.env.PROFILE_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!baseUrl || !internalSecret) {
      throw new Error('Profile Service configuration is missing');
    }

    const response = await fetch(
      `${baseUrl.replace(/\/$/, '')}/internal/recruiters/${encodeURIComponent(userId)}/details`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error('Unable to retrieve recruiter profile');
    }

    const result = (await response.json()) as RecruiterProfileResponse;

    if (!result.success || !result.data) {
      return null;
    }

    return result.data;
  }
}
