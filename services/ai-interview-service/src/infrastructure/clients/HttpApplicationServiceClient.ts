export interface InterviewApplication {
  applicationId: string;
  workerId: string;
  jobId: string;
  recruiterId: string;
  applicationStatus: string;
}

interface ApplicationVerificationResponse {
  success: boolean;
  data?: InterviewApplication;
  message?: string;
}

export class HttpApplicationServiceClient {
  async verifyApplicationAccess(
    applicationId: string,
    workerId: string
  ): Promise<InterviewApplication> {
    const applicationServiceUrl = process.env.APPLICATION_SERVICE_URL || 'http://localhost:4030';

    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('INTERNAL_SERVICE_SECRET is not configured');
    }

    const response = await fetch(
      `${applicationServiceUrl.replace(/\/$/, '')}/internal/applications/${encodeURIComponent(applicationId)}/interview-access`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-secret': internalSecret,
        },
        body: JSON.stringify({ workerId }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      throw new Error('Application not found or access denied');
    }

    if (!response.ok) {
      throw new Error('Unable to verify application access');
    }

    const result = (await response.json()) as ApplicationVerificationResponse;

    if (!result.success || !result.data) {
      throw new Error('Application verification failed');
    }

    return result.data;
  }
}
