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

export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface RecruiterProfile {
  id: string;
  userId: string;
  companyName: string;
  recruiterName: string;
  companyEmail: string;
  phone: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
  approvalStatus: RecruiterApprovalStatus;
  companyRegistrationNumber?: string;
  verificationStatus: RecruiterVerificationStatus;
  verificationDocuments: RecruiterVerificationDocument[];
}

export interface RecruiterProfilePayload {
  companyName: string;
  recruiterName: string;
  companyEmail: string;
  phone: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
  companyRegistrationNumber?: string;
}

interface RecruiterProfileResponse {
  success: boolean;
  message?: string;
  data: RecruiterProfile;
}

export const getMyRecruiterProfile = async (): Promise<RecruiterProfile> => {
  const response = await api.get<RecruiterProfileResponse>('/recruiter-profiles/me');

  return response.data.data;
};

export const createRecruiterProfile = async (
  payload: RecruiterProfilePayload
): Promise<RecruiterProfile> => {
  const response = await api.post<RecruiterProfileResponse>('/recruiter-profiles', payload);

  return response.data.data;
};

export const updateRecruiterProfile = async (
  payload: Partial<RecruiterProfilePayload>
): Promise<RecruiterProfile> => {
  const response = await api.patch<RecruiterProfileResponse>('/recruiter-profiles/me', payload);

  return response.data.data;
};

export const uploadRecruiterVerificationDocument = async (
  documentType: RecruiterVerificationDocumentType,
  file: File
): Promise<{
  verificationStatus: RecruiterVerificationStatus;
  documents: RecruiterVerificationDocument[];
}> => {
  const formData = new FormData();

  formData.append('documentType', documentType);
  formData.append('document', file);

  const response = await api.post<{
    success: boolean;
    message: string;
    data: {
      verificationStatus: RecruiterVerificationStatus;
      documents: RecruiterVerificationDocument[];
    };
  }>('/recruiter-profiles/verification-documents', formData);

  return response.data.data;
};

export type RecruiterVerificationStatus =
  'NOT_SUBMITTED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'ADDITIONAL_INFO_REQUIRED' | 'VERIFIED';

export type RecruiterVerificationDocumentType = 'COMPANY_REGISTRATION' | 'RECRUITER_AUTHORIZATION';

export interface RecruiterVerificationDocument {
  documentType: RecruiterVerificationDocumentType;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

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
  atsResumeId?: string;
}

export interface WorkerProfilePayload {
  professionalTitle: string;
  skills: string[];
  experience: number;
  education: string;
  location: string;
  bio: string;
  resumeUrl?: string;
  atsResumeId?: string;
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
