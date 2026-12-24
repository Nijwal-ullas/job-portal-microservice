import api from './api';

export interface ResumeAnalysis {
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  professionalSummary: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  strengths: string[];
  weaknesses: string[];
  missingInformation: string[];
  improvementSuggestions: string[];
}

export interface AtsScore {
  totalScore: number;
  breakdown: {
    contactInformation: number;
    professionalSummary: number;
    skills: number;
    experience: number;
    education: number;
    projects: number;
    certifications: number;
  };
}

export interface ResumeRecord {
  id: string;
  originalName: string;
  mimeType?: string;
  size?: number;
  fileUrl?: string;
  createdAt?: string;
  extractedText?: string;
  analysis?: ResumeAnalysis;
  atsScore?: AtsScore;
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const uploadResume = async (file: File): Promise<ResumeRecord> => {
  const formData = new FormData();
  formData.append('resume', file);

  const response = await api.post<ApiResponse<ResumeRecord>>('/ats/resume/upload', formData);

  return response.data.data;
};

export const getResumeHistory = async (): Promise<ResumeRecord[]> => {
  const response = await api.get<ApiResponse<ResumeRecord[]>>('/ats/resume/history');

  return response.data.data;
};

export const getResumeById = async (id: string): Promise<ResumeRecord> => {
  const response = await api.get<ApiResponse<ResumeRecord>>(`/ats/resume/${id}`);

  return response.data.data;
};

export interface JobMatchAnalysis {
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  additionalSkills: string[];
  experienceMatch: {
    candidateExperience: string;
    requiredExperience: string;
    isMatch: boolean;
    explanation: string;
  };
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  summary: string;
}

export const getJobMatch = async (jobId: string): Promise<JobMatchAnalysis> => {
  const response = await api.get<ApiResponse<JobMatchAnalysis>>(`/ats/job-match/${jobId}`);

  return response.data.data;
};

export const getRecruiterJobMatch = async (applicationId: string): Promise<JobMatchAnalysis> => {
  const response = await api.get<ApiResponse<JobMatchAnalysis>>(
    `/ats/job-match/recruiter/${encodeURIComponent(applicationId)}`
  );

  return response.data.data;
};

export interface SavedJobMatch {
  jobId: string;
  resumeId: string;
  analysis: JobMatchAnalysis;
  createdAt?: string;
}

export const getSavedJobMatches = async (): Promise<SavedJobMatch[]> => {
  const response = await api.get<ApiResponse<SavedJobMatch[]>>('/ats/job-match/saved');

  return response.data.data;
};

export const getRecruiterResumeByApplication = async (
  applicationId: string,
  resumeId: string
): Promise<ResumeRecord> => {
  const response = await api.get<ApiResponse<ResumeRecord>>(
    `/ats/resume/recruiter/${applicationId}/${resumeId}`
  );

  return response.data.data;
};
