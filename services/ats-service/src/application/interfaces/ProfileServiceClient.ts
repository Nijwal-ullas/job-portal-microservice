export interface WorkerProfileDetails {
  userId: string;
  resumeUrl?: string;
}

export interface ProfileServiceClient {
  getMyWorkerProfile(accessToken: string): Promise<WorkerProfileDetails>;

  getWorkerProfile(workerId: string, accessToken: string): Promise<WorkerProfileDetails>;
}
