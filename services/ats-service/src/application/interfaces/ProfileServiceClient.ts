export interface WorkerProfileDetails {
  userId: string;
  resumeUrl?: string;
  atsResumeId?: string;
}

export interface ProfileServiceClient {
  getMyWorkerProfile(accessToken: string): Promise<WorkerProfileDetails>;
}
