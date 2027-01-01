import api from './api';

export type InterviewQuestionType =
  'INTRODUCTION' | 'THEORY' | 'CODING' | 'PRACTICAL' | 'PROBLEM_SOLVING';

export type InterviewSessionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATED';

export interface InterviewQuestion {
  questionNumber: number;
  question: string;
  category: string;
  type: InterviewQuestionType;
}

export interface InterviewAnswer {
  questionNumber: number;
  answer: string;
  submittedAt?: string;
}

export interface InterviewSession {
  sessionId: string;
  applicationId: string;
  status: InterviewSessionStatus;
  currentQuestionNumber: number;
  totalQuestions: number;
  questions: InterviewQuestion[];
  answers?: InterviewAnswer[];
  resumed: boolean;
}

interface StartInterviewResponse {
  success: boolean;
  message: string;
  data: InterviewSession;
}

interface RecordingConsentApiResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    recordingConsent: {
      acceptedAt: string;
      policyVersion: string;
    };
  };
}

export interface SaveInterviewAnswerResponse {
  sessionId: string;
  status: InterviewSessionStatus;
  currentQuestionNumber: number;
  totalQuestions: number;
  savedAnswer: InterviewAnswer;
}

interface SaveAnswerApiResponse {
  success: boolean;
  message: string;
  data: SaveInterviewAnswerResponse;
}

export interface WorkerInterviewStatus {
  sessionId: string;
  applicationId: string;
  status: InterviewSessionStatus;
  submittedAt?: string;
  evaluatedAt?: string;
  totalScore?: number;
}

interface WorkerInterviewStatusesApiResponse {
  success: boolean;
  message: string;
  data: WorkerInterviewStatus[];
}

export interface InterviewQuestionEvaluation {
  questionNumber: number;
  score: number;
  maxScore: number;
  technicalAccuracy: number;
  relevance: number;
  completeness: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
}

export interface InterviewEvaluation {
  totalScore: number;
  summary: string;
  overallStrengths: string[];
  areasForImprovement: string[];
  questionEvaluations: InterviewQuestionEvaluation[];
}

export interface RecruiterInterviewReport {
  sessionId?: string;
  applicationId: string;
  status: InterviewSessionStatus;
  totalScore: number | null;
  submittedAt: string | null;
  evaluatedAt: string | null;
  evaluation: InterviewEvaluation | null;
}

interface RecruiterInterviewReportApiResponse {
  success: boolean;
  message: string;
  data: RecruiterInterviewReport;
}

interface EvaluateRecruiterInterviewApiResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    applicationId: string;
    status: InterviewSessionStatus;
    totalScore?: number;
    evaluatedAt?: string;
    evaluation?: InterviewEvaluation;
    alreadyEvaluated: boolean;
  };
}

export const getMyInterviewStatuses = async (): Promise<WorkerInterviewStatus[]> => {
  const response = await api.get<WorkerInterviewStatusesApiResponse>('/ai-interviews/my-statuses');

  return response.data.data;
};

export const startInterview = async (applicationId: string): Promise<InterviewSession> => {
  const response = await api.post<StartInterviewResponse>('/ai-interviews/start', {
    applicationId,
  });

  return response.data.data;
};

export const acceptRecordingConsent = async (
  sessionId: string
): Promise<RecordingConsentApiResponse['data']> => {
  const response = await api.post<RecordingConsentApiResponse>(
    `/ai-interviews/${encodeURIComponent(sessionId)}/recording-consent`
  );

  return response.data.data;
};

export type InterviewRecordingType = 'WEBCAM' | 'SCREEN';

export interface RecruiterRecordingPlayback {
  recordingType: InterviewRecordingType;
  playbackUrl: string;
  expiresAt: string | number;
}

interface RecruiterRecordingPlaybackApiResponse {
  success: boolean;
  message: string;
  data: RecruiterRecordingPlayback;
}

interface RecordingUploadSignatureResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    recordingType: InterviewRecordingType;
    cloudName: string;
    apiKey: string;
    timestamp: number;
    publicId: string;
    signature: string;
    resourceType: 'video';
    deliveryType: 'authenticated';
  };
}

interface SaveUploadedRecordingResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    recordingType: InterviewRecordingType;
    status: 'UPLOADED';
  };
}

export const getRecordingUploadSignature = async (
  sessionId: string,
  recordingType: InterviewRecordingType
) => {
  const response = await api.post<RecordingUploadSignatureResponse>(
    `/ai-interviews/${encodeURIComponent(sessionId)}/recording-upload-signature`,
    { recordingType }
  );

  return response.data.data;
};

export const uploadInterviewRecording = async (
  file: Blob,
  signature: Awaited<ReturnType<typeof getRecordingUploadSignature>>
): Promise<string> => {
  const formData = new FormData();

  formData.append('file', file, `${signature.recordingType.toLowerCase()}.webm`);
  formData.append('api_key', signature.apiKey);
  formData.append('timestamp', String(signature.timestamp));
  formData.append('signature', signature.signature);
  formData.append('public_id', signature.publicId);
  formData.append('type', signature.deliveryType);
  formData.append('overwrite', 'false');

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${signature.cloudName}/video/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error('Failed to upload interview recording to Cloudinary');
  }

  const result = (await response.json()) as {
    public_id: string;
  };

  if (!result.public_id) {
    throw new Error('Cloudinary did not return a recording public ID');
  }

  return result.public_id;
};

export const completeInterviewRecording = async (
  sessionId: string,
  recordingType: InterviewRecordingType,
  publicId: string
) => {
  const response = await api.post<SaveUploadedRecordingResponse>(
    `/ai-interviews/${encodeURIComponent(sessionId)}/recordings/complete`,
    {
      recordingType,
      publicId,
    }
  );

  return response.data.data;
};

export const saveInterviewAnswer = async (
  sessionId: string,
  questionNumber: number,
  answer: string
): Promise<SaveInterviewAnswerResponse> => {
  const response = await api.put<SaveAnswerApiResponse>(
    `/ai-interviews/${encodeURIComponent(sessionId)}/answers`,
    {
      questionNumber,
      answer,
    }
  );

  return response.data.data;
};

export interface SubmitInterviewResponse {
  sessionId: string;
  applicationId: string;
  status: InterviewSessionStatus;
  submittedAt: string;
  totalQuestions: number;
  answeredQuestions: number;
  totalScore?: number;
  evaluatedAt?: string;
  evaluationPending?: boolean;
}

interface SubmitInterviewApiResponse {
  success: boolean;
  message: string;
  data: SubmitInterviewResponse;
}

export const submitInterview = async (sessionId: string): Promise<SubmitInterviewResponse> => {
  const response = await api.post<SubmitInterviewApiResponse>(
    `/ai-interviews/${encodeURIComponent(sessionId)}/submit`
  );

  return response.data.data;
};

export const getRecruiterInterviewReport = async (
  applicationId: string
): Promise<RecruiterInterviewReport> => {
  const response = await api.get<RecruiterInterviewReportApiResponse>(
    `/ai-interviews/recruiter/applications/${encodeURIComponent(applicationId)}/report`
  );

  return response.data.data;
};

export const evaluateRecruiterInterview = async (
  applicationId: string
): Promise<EvaluateRecruiterInterviewApiResponse['data']> => {
  const response = await api.post<EvaluateRecruiterInterviewApiResponse>(
    `/ai-interviews/recruiter/applications/${encodeURIComponent(applicationId)}/evaluate`
  );

  return response.data.data;
};

export const getRecruiterRecordingPlayback = async (
  sessionId: string,
  recordingType: InterviewRecordingType
): Promise<RecruiterRecordingPlayback> => {
  const response = await api.get<RecruiterRecordingPlaybackApiResponse>(
    `/ai-interviews/recruiter/sessions/${encodeURIComponent(sessionId)}/recording-playback`,
    {
      params: { recordingType },
    }
  );

  return response.data.data;
};
