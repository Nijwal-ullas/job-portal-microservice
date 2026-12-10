import api from './api';

export interface PublicRecruiterProfile {
  userId: string;
  companyName: string;
  industry: string;
  description: string;
  location: string;
  website?: string;
}

interface PublicRecruiterProfileResponse {
  success: boolean;
  data: PublicRecruiterProfile;
}

export const getPublicRecruiterProfile = async (
  userId: string
): Promise<PublicRecruiterProfile> => {
  const response = await api.get<PublicRecruiterProfileResponse>(
    `/recruiter-profiles/public/${userId}`
  );

  return response.data.data;
};

export interface WorkerProfile {
  id: string;
  userId: string;
  professionalTitle: string;
  skills: string[];
  experience: number;
  education: string;
  location: string;
  bio: string;
  resumeUrl?: string;
}

export interface WorkerProfilePayload {
  professionalTitle: string;
  skills: string[];
  experience: number;
  education: string;
  location: string;
  bio: string;
  resumeUrl?: string;
}

interface WorkerProfileResponse {
  success: boolean;
  message?: string;
  data: WorkerProfile;
}

export const getMyWorkerProfile = async (): Promise<WorkerProfile> => {
  const response = await api.get<WorkerProfileResponse>('/worker-profiles/me');

  return response.data.data;
};

export const createWorkerProfile = async (
  payload: WorkerProfilePayload
): Promise<WorkerProfile> => {
  const response = await api.post<WorkerProfileResponse>('/worker-profiles', payload);

  return response.data.data;
};

export const updateWorkerProfile = async (
  payload: Partial<WorkerProfilePayload>
): Promise<WorkerProfile> => {
  const response = await api.patch<WorkerProfileResponse>('/worker-profiles/me', payload);

  return response.data.data;
};

export const getWorkerProfileByUserId = async (userId: string): Promise<WorkerProfile> => {
  const response = await api.get<WorkerProfileResponse>(`/worker-profiles/${userId}`);

  return response.data.data;
};
