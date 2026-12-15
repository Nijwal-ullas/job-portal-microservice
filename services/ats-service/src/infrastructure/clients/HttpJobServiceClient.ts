import type {
  JobDetails,
  JobServiceClient,
} from '../../application/interfaces/JobServiceClient.js';

export class HttpJobServiceClient implements JobServiceClient {
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = process.env.JOB_SERVICE_URL || 'http://localhost:4025';
  }

  async getJobById(jobId: string): Promise<JobDetails> {
    const response = await fetch(`${this.baseUrl}/jobs/${encodeURIComponent(jobId)}`);

    if (response.status === 404) {
      throw new Error('Job not found');
    }

    if (!response.ok) {
      throw new Error('Unable to retrieve job details');
    }

    const result: unknown = await response.json();

    if (!result || typeof result !== 'object') {
      throw new Error('Invalid response from Job Service');
    }

    const responseData = result as {
      data?: unknown;
    };

    const data = responseData.data;

    if (!data || typeof data !== 'object') {
      throw new Error('Job details are missing');
    }

    const raw = data as Record<string, unknown>;

    const jobData =
      raw.props && typeof raw.props === 'object' ? (raw.props as Record<string, unknown>) : raw;

    const requiredString = (field: string): string => {
      const value = jobData[field];

      if (typeof value !== 'string') {
        throw new Error(`Invalid job field: ${field}`);
      }

      return value;
    };

    const experienceMin = Number(jobData.experienceMin);
    const experienceMax = Number(jobData.experienceMax);

    if (!Number.isFinite(experienceMin) || !Number.isFinite(experienceMax)) {
      throw new Error('Invalid job experience requirements');
    }

    if (
      !Array.isArray(jobData.skills) ||
      !jobData.skills.every((skill) => typeof skill === 'string')
    ) {
      throw new Error('Invalid job skills');
    }

    return {
      id: requiredString('id'),
      title: requiredString('title'),
      description: requiredString('description'),
      skills: jobData.skills,
      experienceMin,
      experienceMax,
      employmentType: requiredString('employmentType'),
      workMode: requiredString('workMode'),
      status: requiredString('status'),
    };
  }
}
