import api from './api';

export interface ApplyForJobPayload {
  jobId: string;
  resumeUrl: string;
  atsResumeId?: string;
  coverLetter?: string;
}

export interface ApplicationApiResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export interface MyApplication {
  id: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  resumeUrl: string;
  coverLetter?: string;
  status: 'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';
  atsResumeId?: string;
}

export const applyForJob = async (payload: ApplyForJobPayload): Promise<ApplicationApiResponse> => {
  const response = await api.post<ApplicationApiResponse>('/applications', payload);

  return response.data;
};

interface ApplicationEntityResponse {
  props: MyApplication;
}

interface MyApplicationsResponse {
  success: boolean;
  data: ApplicationEntityResponse[];
}

export const getMyApplications = async (): Promise<MyApplication[]> => {
  const response = await api.get<MyApplicationsResponse>('/applications/my-applications');

  return response.data.data.map((item) => item.props);
};

export const withdrawApplication = async (applicationId: string): Promise<void> => {
  await api.patch(`/applications/${applicationId}/withdraw`);
};

export type RecruiterApplicationStatus =
  'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';

export interface RecruiterApplication {
  id: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  resumeUrl: string;
  coverLetter?: string;
  status: RecruiterApplicationStatus;
  atsResumeId?: string;
}

interface RecruiterApplicationsResponse {
  success: boolean;
  data: {
    props: RecruiterApplication;
  }[];
}

export const getRecruiterApplications = async (): Promise<RecruiterApplication[]> => {
  const response = await api.get<RecruiterApplicationsResponse>('/applications/recruiter');

  return response.data.data.map((item) => item.props);
};

export const updateApplicationStatus = async (
  applicationId: string,
  status: RecruiterApplicationStatus
): Promise<void> => {
  await api.patch(`/applications/${applicationId}/status`, { status });
};
