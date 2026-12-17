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
