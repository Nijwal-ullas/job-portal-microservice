import api from './api';

export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type RecruiterVerificationStatus =
  'NOT_SUBMITTED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'ADDITIONAL_INFO_REQUIRED' | 'VERIFIED';

export type RecruiterVerificationDocumentType = 'COMPANY_REGISTRATION' | 'RECRUITER_AUTHORIZATION';

export type WorkerAccountStatus = 'ACTIVE' | 'SUSPENDED';

export interface AdminRecruiter {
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
  verificationDocuments: {
    documentType: RecruiterVerificationDocumentType;
    originalName: string;
    uploadedAt: string;
  }[];
}

interface RecruitersResponse {
  success: boolean;
  message: string;
  data: AdminRecruiter[];
}

interface RecruiterResponse {
  success: boolean;
  message: string;
  data: AdminRecruiter;
}

export const getAllRecruiters = async (): Promise<AdminRecruiter[]> => {
  const response = await api.get<RecruitersResponse>('/admin/recruiters');

  return response.data.data;
};

export const updateRecruiterApproval = async (
  recruiterId: string,
  approvalStatus: RecruiterApprovalStatus
): Promise<AdminRecruiter> => {
  const response = await api.patch<RecruiterResponse>(`/admin/recruiters/${recruiterId}/approval`, {
    approvalStatus,
  });

  return response.data.data;
};

export interface AdminRecruiterVerificationDocument {
  documentType: RecruiterVerificationDocumentType;
  originalName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

export interface AdminRecruiterApprovalReview {
  reviewedBy: string;
  previousStatus: RecruiterApprovalStatus;
  newStatus: RecruiterApprovalStatus;
  reason?: string;
  reviewedAt: string;
}

export interface AdminRecruiterVerificationDetails {
  id: string;
  companyName: string;
  recruiterName: string;
  companyRegistrationNumber?: string;
  approvalStatus: RecruiterApprovalStatus;
  verificationStatus: RecruiterVerificationStatus;
  documents: AdminRecruiterVerificationDocument[];
  approvalReviewHistory: AdminRecruiterApprovalReview[];
}

interface RecruiterVerificationResponse {
  success: boolean;
  message: string;
  data: AdminRecruiterVerificationDetails;
}

interface RecruiterDocumentDownloadResponse {
  success: boolean;
  message: string;
  data: {
    downloadUrl: string;
    expiresIn: number;
  };
}

export const getRecruiterVerificationDetails = async (
  recruiterId: string
): Promise<AdminRecruiterVerificationDetails> => {
  const response = await api.get<RecruiterVerificationResponse>(
    `/admin/recruiters/${recruiterId}/verification`
  );

  return response.data.data;
};

export const getRecruiterVerificationDocumentUrl = async (
  recruiterId: string,
  documentType: RecruiterVerificationDocumentType
): Promise<{ downloadUrl: string; expiresIn: number }> => {
  const response = await api.get<RecruiterDocumentDownloadResponse>(
    `/admin/recruiters/${recruiterId}/verification/documents/${documentType}/download`
  );

  return response.data.data;
};

export interface AdminWorker {
  id: string;
  name: string;
  email: string;
  role: 'WORKER';
  accountStatus: WorkerAccountStatus;
  suspensionReason: string | null;
}

interface WorkersResponse {
  success: boolean;
  data: AdminWorker[];
}

interface WorkerResponse {
  success: boolean;
  message: string;
  data: AdminWorker;
}

export const getAllWorkers = async (): Promise<AdminWorker[]> => {
  const response = await api.get<WorkersResponse>('/auth/admin/workers');

  return response.data.data;
};

export const updateWorkerAccountStatus = async (
  workerId: string,
  accountStatus: WorkerAccountStatus,
  reason?: string
): Promise<AdminWorker> => {
  const response = await api.patch<WorkerResponse>(`/auth/admin/workers/${workerId}/status`, {
    accountStatus,
    reason,
  });

  return response.data.data;
};

export interface AdminWorkerProfile {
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

interface WorkerProfileResponse {
  success: boolean;
  message: string;
  data: AdminWorkerProfile;
}

export const getWorkerProfileByUserId = async (userId: string): Promise<AdminWorkerProfile> => {
  const response = await api.get<WorkerProfileResponse>(`/admin/workers/${userId}/profile`);

  return response.data.data;
};

export type AdminApplicationStatus =
  'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';

export interface AdminWorkerApplication {
  id: string;
  jobId: string;
  recruiterId: string;
  workerId: string;
  resumeUrl: string;
  coverLetter?: string;
  status: AdminApplicationStatus;
  createdAt?: string;
  updatedAt?: string;
}

interface WorkerApplicationsResponse {
  success: boolean;
  message: string;
  data: (AdminWorkerApplication | { props: AdminWorkerApplication })[];
}

export const getWorkerApplicationsByUserId = async (
  workerId: string
): Promise<AdminWorkerApplication[]> => {
  const response = await api.get<WorkerApplicationsResponse>(
    `/applications/admin/workers/${workerId}/applications`
  );

  return response.data.data.map((item) => {
    const application = 'props' in item ? item.props : item;

    return { ...application };
  });
};

interface AllApplicationsResponse {
  success: boolean;
  message: string;
  data: (AdminWorkerApplication | { props: AdminWorkerApplication })[];
}

export const getAllApplicationsForAdmin = async (): Promise<AdminWorkerApplication[]> => {
  const response = await api.get<AllApplicationsResponse>('/applications/admin/all');

  return response.data.data.map((item) => {
    const application = 'props' in item ? item.props : item;

    return { ...application };
  });
};

export type AdminJobStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED';

export interface AdminJob {
  id: string;
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: string;
  workMode: string;
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
  status: AdminJobStatus;
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
  archiveReason?: string;
}

interface AdminJobEntityResponse {
  props: AdminJob & {
    id?: string;
  };
}

interface AdminJobsResponse {
  success: boolean;
  message?: string;
  data: (AdminJob | AdminJobEntityResponse)[];
}

export const getJobById = async (jobId: string): Promise<AdminJob> => {
  const response = await api.get<{
    success: boolean;
    data: AdminJob | AdminJobEntityResponse;
  }>(`/jobs/${jobId}`);

  const job = response.data.data;

  return 'props' in job ? job.props : job;
};

export const getAllJobsForAdmin = async (): Promise<AdminJob[]> => {
  const response = await api.get<AdminJobsResponse>('/jobs/admin/all');

  return response.data.data.map((item) => {
    const job = 'props' in item ? item.props : item;

    return { ...job };
  });
};

export const deleteAdminJob = async (jobId: string): Promise<void> => {
  await api.delete(`/jobs/admin/${jobId}`);
};

export const restoreAdminJob = async (jobId: string): Promise<void> => {
  await api.patch(`/jobs/admin/${jobId}/restore`);
};
