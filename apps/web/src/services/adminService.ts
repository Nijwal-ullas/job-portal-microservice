import api from './api';

export type RecruiterApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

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
