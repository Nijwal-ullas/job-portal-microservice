import type { JobServiceClient } from '../../application/use-cases/ApplyForJob.js';

interface JobData {
  id?: string;
  _id?: string;
  recruiterId?: string;
  status?: string;
  openings?: number;
  isArchived?: boolean;
}

interface JobServiceResponse {
  success: boolean;
  message?: string;
  data: {
    props?: JobData;
  } & JobData;
}

export class HttpJobServiceClient implements JobServiceClient {
  private readonly baseUrl = process.env.JOB_SERVICE_URL || 'http://localhost:4025';

  async getJobById(jobId: string): Promise<{
    id: string;
    recruiterId: string;
    status: string;
    openings: number;
    isArchived: boolean;
  } | null> {
    const response = await fetch(`${this.baseUrl}/jobs/${jobId}`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error('Failed to communicate with Job Service');
    }

    const result = (await response.json()) as JobServiceResponse;
    const job: JobData = result.data.props ?? result.data;

    return {
      id: job.id ?? job._id ?? '',
      recruiterId: job.recruiterId ?? '',
      status: job.status ?? '',
      openings: job.openings ?? 0,
      isArchived: job.isArchived ?? false,
    };
  }
}
