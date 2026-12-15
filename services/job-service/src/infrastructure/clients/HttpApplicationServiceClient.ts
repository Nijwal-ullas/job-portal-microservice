interface CloseJobApplicationsResponse {
  success: boolean;
  message?: string;
  data?: {
    rejectedCount: number;
  };
}

export class HttpApplicationServiceClient {
  private readonly baseUrl = process.env.APPLICATION_SERVICE_URL || 'http://localhost:4030';

  async closeJobApplications(jobId: string, recruiterId: string): Promise<number> {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;

    if (!internalSecret) {
      throw new Error('Internal service secret is not configured');
    }

    const response = await fetch(`${this.baseUrl}/internal/jobs/${jobId}/close-applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-service-secret': internalSecret,
      },
      body: JSON.stringify({ recruiterId }),
    });

    const result = (await response.json()) as CloseJobApplicationsResponse;

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to process job applications');
    }

    return result.data?.rejectedCount ?? 0;
  }
}
