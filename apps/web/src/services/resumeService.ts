import api from './api';
import type { WorkerProfile } from './profileService';

interface ResumeUploadResponse {
  success: boolean;
  message: string;
  data: WorkerProfile;
}

export const uploadWorkerResume = async (file: File): Promise<WorkerProfile> => {
  const formData = new FormData();

  formData.append('resume', file);

  const response = await api.post<ResumeUploadResponse>('/worker-profiles/me/resume', formData);

  return response.data.data;
};
