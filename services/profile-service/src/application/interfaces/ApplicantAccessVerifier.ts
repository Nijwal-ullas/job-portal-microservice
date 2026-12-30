export interface ApplicantAccessVerifier {
  canAccessWorkerProfile(recruiterId: string, workerId: string): Promise<boolean>;
}
