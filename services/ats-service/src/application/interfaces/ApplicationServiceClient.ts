export interface ApplicationDetails {
  id: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  atsResumeId?: string;
  resumeUrl: string;
}

export interface ApplicationServiceClient {
  getApplicationById(applicationId: string, accessToken: string): Promise<ApplicationDetails>;
}
