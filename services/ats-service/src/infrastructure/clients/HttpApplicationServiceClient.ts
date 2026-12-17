import type {
  ApplicationDetails,
  ApplicationServiceClient,
} from '../../application/interfaces/ApplicationServiceClient.js';

export class HttpApplicationServiceClient implements ApplicationServiceClient {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.APPLICATION_SERVICE_URL || 'http://localhost:4030';
  }

  async getApplicationById(
    applicationId: string,
    accessToken: string
  ): Promise<ApplicationDetails> {
    const response = await fetch(
      `${this.baseUrl}/applications/${encodeURIComponent(applicationId)}`,
      {
        headers: {
          Authorization: accessToken,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    if (response.status === 403) {
      throw new Error('You are not authorized to view this application');
    }

    if (response.status === 404) {
      throw new Error('Application not found');
    }

    if (!response.ok) {
      throw new Error('Unable to retrieve application details');
    }

    const result: unknown = await response.json();

    if (!result || typeof result !== 'object') {
      throw new Error('Invalid response from Application Service');
    }

    const responseData = (result as { data?: unknown }).data;

    if (!responseData || typeof responseData !== 'object') {
      throw new Error('Application details are missing');
    }

    const raw = responseData as Record<string, unknown>;

    const application =
      raw.props && typeof raw.props === 'object' ? (raw.props as Record<string, unknown>) : raw;

    const requiredString = (field: string): string => {
      const value = application[field];

      if (typeof value !== 'string' || !value.trim()) {
        throw new Error(`Invalid application field: ${field}`);
      }

      return value;
    };

    const atsResumeId =
      typeof application.atsResumeId === 'string' ? application.atsResumeId : undefined;

    return {
      id: requiredString('id'),
      jobId: requiredString('jobId'),
      workerId: requiredString('workerId'),
      recruiterId: requiredString('recruiterId'),
      resumeUrl: requiredString('resumeUrl'),
      atsResumeId,
    };
  }
}
