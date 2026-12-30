import type { ApplicantAccessVerifier } from '../../application/interfaces/ApplicantAccessVerifier.js';

interface ApplicantAccessResponse {
  success: boolean;
  data?: {
    authorized: boolean;
  };
}

export class HttpApplicantAccessVerifier implements ApplicantAccessVerifier {
  async canAccessWorkerProfile(recruiterId: string, workerId: string): Promise<boolean> {
    const applicationServiceUrl = process.env.APPLICATION_SERVICE_URL ?? 'http://localhost:4030';

    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('INTERNAL_SERVICE_SECRET is not configured');
    }

    const response = await fetch(
      `${applicationServiceUrl.replace(/\/$/, '')}/internal/recruiters/${encodeURIComponent(recruiterId)}/workers/${encodeURIComponent(workerId)}/access`,
      {
        method: 'GET',
        headers: {
          'x-internal-service-secret': internalSecret,
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      return false;
    }

    if (!response.ok) {
      throw new Error(`Applicant access verification failed: ${response.status}`);
    }

    const result = (await response.json()) as ApplicantAccessResponse;

    if (typeof result.success !== 'boolean') {
      throw new Error('Invalid applicant access response');
    }

    if (result.success !== true || result.data?.authorized !== true) {
      return false;
    }

    return true;
  }
}
