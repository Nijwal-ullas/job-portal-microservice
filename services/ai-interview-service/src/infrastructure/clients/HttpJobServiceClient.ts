export interface InterviewJobDetails {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  skills: string[];
  experienceMin: number;
  experienceMax: number;
  employmentType: string;
  workMode: string;
  status: string;
  isArchived: boolean;
}

interface JobServiceResponse {
  success: boolean;
  message?: string;
  data: {
    props?: Partial<InterviewJobDetails>;
  } & Partial<InterviewJobDetails>;
}

export class HttpJobServiceClient {
  private readonly baseUrl = process.env.JOB_SERVICE_URL || 'http://localhost:4025';

  async getJobById(jobId: string): Promise<InterviewJobDetails> {
    const response = await fetch(
      `${this.baseUrl.replace(/\/$/, '')}/jobs/${encodeURIComponent(jobId)}`,
      {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      }
    );

    if (response.status === 404) {
      throw new Error('Job not found');
    }

    if (!response.ok) {
      throw new Error('Failed to communicate with Job Service');
    }

    const result = (await response.json()) as JobServiceResponse;

    if (!result.success || !result.data) {
      throw new Error('Invalid response from Job Service');
    }

    const job = result.data.props ?? result.data;

    if (!job.title || !job.description || !job.id) {
      throw new Error('Job details are incomplete');
    }

    return {
      id: job.id,
      recruiterId: job.recruiterId ?? '',
      title: job.title,
      description: job.description,
      skills: job.skills ?? [],
      experienceMin: job.experienceMin ?? 0,
      experienceMax: job.experienceMax ?? 0,
      employmentType: job.employmentType ?? '',
      workMode: job.workMode ?? '',
      status: job.status ?? '',
      isArchived: job.isArchived ?? false,
    };
  }
}
