import type {
  ProfileServiceClient,
  WorkerProfileDetails,
} from '../../application/interfaces/ProfileServiceClient.js';

export class HttpProfileServiceClient implements ProfileServiceClient {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.PROFILE_SERVICE_URL || 'http://localhost:4020';
  }

  private async fetchWorkerProfile(
    endpoint: string,
    accessToken: string
  ): Promise<WorkerProfileDetails> {
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}${endpoint}`, {
      headers: {
        Authorization: accessToken.startsWith('Bearer ') ? accessToken : `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (response.status === 404) {
      throw new Error('Worker profile not found');
    }

    if (response.status === 401 || response.status === 403) {
      throw new Error('Unable to access worker profile');
    }

    if (!response.ok) {
      throw new Error('Profile Service is unavailable');
    }

    const result: unknown = await response.json();

    if (!result || typeof result !== 'object') {
      throw new Error('Invalid response from Profile Service');
    }

    const responseData = result as {
      success?: boolean;
      data?: unknown;
    };

    if (!responseData.success || !responseData.data || typeof responseData.data !== 'object') {
      throw new Error('Worker profile data is missing');
    }

    const profile = responseData.data as Record<string, unknown>;

    if (typeof profile.userId !== 'string') {
      throw new Error('Invalid worker profile');
    }

    return {
      userId: profile.userId,
      resumeUrl: typeof profile.resumeUrl === 'string' ? profile.resumeUrl : undefined,
    };
  }

  async getMyWorkerProfile(accessToken: string): Promise<WorkerProfileDetails> {
    return this.fetchWorkerProfile('/worker-profiles/me', accessToken);
  }

  async getWorkerProfile(workerId: string, accessToken: string): Promise<WorkerProfileDetails> {
    if (!workerId.trim()) {
      throw new Error('Worker ID is required');
    }

    return this.fetchWorkerProfile(`/worker-profiles/${encodeURIComponent(workerId)}`, accessToken);
  }
}
