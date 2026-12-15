export interface JobDetails {
  id: string;
  title: string;
  description: string;
  skills: string[];
  experienceMin: number;
  experienceMax: number;
  employmentType: string;
  workMode: string;
  status: string;
}

export interface JobServiceClient {
  getJobById(jobId: string): Promise<JobDetails>;
}
