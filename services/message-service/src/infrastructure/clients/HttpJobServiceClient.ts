import type { JobDetailsReader } from '../../application/interfaces/JobDetailsReader.js';
export interface JobDetails {
  jobId: string;
  jobTitle: string;
}

interface JobDetailsResponse {
  success: boolean;
  data?: {
    id: string;
    title: string;
  };
}

export class HttpJobServiceClient implements JobDetailsReader {
  async getJobById(jobId: string): Promise<JobDetails | null> {
    const baseUrl = process.env.JOB_SERVICE_URL;
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!baseUrl || !internalSecret) {
      throw new Error('Job Service configuration is missing');
    }

    const response = await fetch(
      `${baseUrl.replace(/\/$/, '')}/internal/jobs/${encodeURIComponent(jobId)}/details`,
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
      throw new Error('Unable to retrieve job details');
    }

    const result = (await response.json()) as JobDetailsResponse;

    if (!result.success || !result.data) {
      return null;
    }

    return {
      jobId: result.data.id,
      jobTitle: result.data.title,
    };
  }
}
