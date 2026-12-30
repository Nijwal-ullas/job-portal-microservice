export interface ApplicationAccess {
  applicationId: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  applicationStatus: string;
}

export interface ApplicationAccessVerifier {
  verifyApplicationAccess(applicationId: string, userId: string): Promise<ApplicationAccess | null>;
}
