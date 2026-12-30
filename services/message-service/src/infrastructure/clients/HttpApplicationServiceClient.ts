import type { ApplicationAccessVerifier } from '../../application/interfaces/ApplicationAccessVerifier.js';
export interface ApplicationAccess {
  applicationId: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  applicationStatus: string;
}

interface ApplicationAccessResponse {
  success: boolean;
  data?: {
    authorized: boolean;
    applicationId?: string;
    jobId?: string;
    workerId?: string;
    recruiterId?: string;
    applicationStatus?: string;
  };
}

export class HttpApplicationServiceClient implements ApplicationAccessVerifier {
  async verifyApplicationAccess(
    applicationId: string,
    userId: string
  ): Promise<ApplicationAccess | null> {
    const baseUrl = process.env.APPLICATION_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!baseUrl || !internalSecret) {
      throw new Error('Application Service configuration is missing');
    }

    const response = await fetch(
      `${baseUrl.replace(/\/$/, '')}/internal/applications/${encodeURIComponent(applicationId)}/message-access`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-service-secret': internalSecret,
        },
        body: JSON.stringify({ userId }),
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error('Unable to verify application access');
    }

    const result = (await response.json()) as ApplicationAccessResponse;

    if (!result.success || !result.data?.authorized) {
      return null;
    }

    const data = result.data;

    if (
      !data.applicationId ||
      !data.jobId ||
      !data.workerId ||
      !data.recruiterId ||
      !data.applicationStatus
    ) {
      throw new Error('Invalid application access response');
    }

    return {
      applicationId: data.applicationId,
      jobId: data.jobId,
      workerId: data.workerId,
      recruiterId: data.recruiterId,
      applicationStatus: data.applicationStatus,
    };
  }
}
