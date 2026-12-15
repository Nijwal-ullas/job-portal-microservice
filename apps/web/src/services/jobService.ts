import api from './api';

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';

export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';

export interface Job {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  workMode: WorkMode;
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
  archiveReason?: string;
}

interface JobEntityResponse {
  props: Job;
}

interface GetJobsResponse {
  success: boolean;
  data: JobEntityResponse[];
}

export const getAllJobs = async (): Promise<Job[]> => {
  const response = await api.get<GetJobsResponse>('/jobs');

  return response.data.data.map((item) => item.props);
};

interface GetJobByIdResponse {
  success: boolean;
  data: JobEntityResponse | Job;
}

export const getJobById = async (jobId: string): Promise<Job> => {
  const response = await api.get<GetJobByIdResponse>(`/jobs/${jobId}`);

  const jobData = response.data.data;

  return 'props' in jobData ? jobData.props : jobData;
};

export type CreateJobPayload = Omit<Job, 'id' | 'recruiterId' | 'status'>;

interface SingleJobResponse {
  success: boolean;
  data: JobEntityResponse | Job;
}

interface MyJobsResponse {
  success: boolean;
  data: JobEntityResponse[];
}

export const createJob = async (payload: CreateJobPayload): Promise<Job> => {
  const response = await api.post<SingleJobResponse>('/jobs', payload);

  const jobData = response.data.data;
  return 'props' in jobData ? jobData.props : jobData;
};

export const getMyJobs = async (): Promise<Job[]> => {
  const response = await api.get<MyJobsResponse>('/jobs/my-jobs');

  return response.data.data.map((item) => item.props);
};

export const updateJob = async (
  jobId: string,
  payload: Partial<CreateJobPayload>
): Promise<Job> => {
  const response = await api.put<SingleJobResponse>(`/jobs/${jobId}`, payload);

  const jobData = response.data.data;
  return 'props' in jobData ? jobData.props : jobData;
};

export const changeJobStatus = async (jobId: string, status: Job['status']): Promise<void> => {
  await api.patch(`/jobs/${jobId}/status`, { status });
};

export const deleteJob = async (jobId: string): Promise<void> => {
  await api.delete(`/jobs/${jobId}`);
};
