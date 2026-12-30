export interface RecruiterProfileDetails {
  recruiterName: string;
  companyName: string;
}

export interface RecruiterProfileReader {
  getRecruiterByUserId(userId: string): Promise<RecruiterProfileDetails | null>;
}
