import api from './api';
import type { WorkerProfile } from './profileService';
import { uploadResume } from './atsService';

interface ResumeUploadResponse {
  success: boolean;
  message: string;
  data: WorkerProfile;
}

export const uploadWorkerResume = async (file: File): Promise<WorkerProfile> => {
  const atsResume = await uploadResume(file);

  if (!atsResume.id) {
    throw new Error('ATS Service did not return a resume ID');
  }

  const formData = new FormData();

  formData.append('resume', file);
  formData.append('atsResumeId', atsResume.id);

  const response = await api.post<ResumeUploadResponse>('/worker-profiles/me/resume', formData);

  return response.data.data;
};
