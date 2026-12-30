export interface JobDetails {
  jobTitle: string;
}

export interface JobDetailsReader {
  getJobById(jobId: string): Promise<JobDetails | null>;
}
