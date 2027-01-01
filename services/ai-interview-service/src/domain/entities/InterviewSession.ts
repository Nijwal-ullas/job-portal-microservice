export type InterviewSessionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'SUBMITTED' | 'EVALUATED';

export type InterviewQuestionType =
  'INTRODUCTION' | 'THEORY' | 'CODING' | 'PRACTICAL' | 'PROBLEM_SOLVING';

export interface InterviewAnswer {
  questionNumber: number;
  answer: string;
  submittedAt?: Date;
}

export interface InterviewQuestion {
  questionNumber: number;
  question: string;
  category: string;
  type: InterviewQuestionType;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  expectedSkills: string[];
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

export interface InterviewSessionProps {
  id: string;
  applicationId: string;
  workerId: string;
  jobId: string;
  recruiterId: string;
  status: InterviewSessionStatus;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  currentQuestionNumber: number;
  startedAt?: Date;
  submittedAt?: Date;
  evaluatedAt?: Date;
  totalScore?: number;
  evaluation?: InterviewEvaluation;
  recordingConsent?: InterviewRecordingConsent;
  recordings?: InterviewRecording[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class InterviewSession {
  private constructor(private readonly props: InterviewSessionProps) {}

  static create(props: InterviewSessionProps): InterviewSession {
    if (!props.applicationId.trim()) {
      throw new Error('Application ID is required');
    }

    if (!props.workerId.trim()) {
      throw new Error('Worker ID is required');
    }

    if (!props.jobId.trim()) {
      throw new Error('Job ID is required');
    }

    if (!props.questions.length) {
      throw new Error('Interview questions are required');
    }

    return new InterviewSession(props);
  }

  get id(): string {
    return this.props.id;
  }

  get applicationId(): string {
    return this.props.applicationId;
  }

  get workerId(): string {
    return this.props.workerId;
  }

  get jobId(): string {
    return this.props.jobId;
  }

  get recruiterId(): string {
    return this.props.recruiterId;
  }

  get status(): InterviewSessionStatus {
    return this.props.status;
  }

  get questions(): InterviewQuestion[] {
    return this.props.questions;
  }

  get answers(): InterviewAnswer[] {
    return this.props.answers;
  }

  get currentQuestionNumber(): number {
    return this.props.currentQuestionNumber;
  }

  get startedAt(): Date | undefined {
    return this.props.startedAt;
  }

  get submittedAt(): Date | undefined {
    return this.props.submittedAt;
  }

  get evaluatedAt(): Date | undefined {
    return this.props.evaluatedAt;
  }

  get totalScore(): number | undefined {
    return this.props.totalScore;
  }

  get evaluation(): InterviewEvaluation | undefined {
    return this.props.evaluation;
  }

  get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  get updatedAt(): Date | undefined {
    return this.props.updatedAt;
  }

  get recordingConsent(): InterviewRecordingConsent | undefined {
    return this.props.recordingConsent;
  }

  get recordings(): InterviewRecording[] {
    return this.props.recordings ?? [];
  }

  acceptRecordingConsent(policyVersion: string): void {
    if (this.props.status === 'SUBMITTED' || this.props.status === 'EVALUATED') {
      throw new Error('Recording consent cannot be provided after interview submission');
    }

    if (!policyVersion.trim()) {
      throw new Error('Recording policy version is required');
    }

    if (this.props.recordingConsent) {
      if (this.props.recordingConsent.policyVersion === policyVersion) {
        return;
      }

      throw new Error('Recording consent already exists with a different policy version');
    }

    this.props.recordingConsent = {
      acceptedAt: new Date(),
      policyVersion,
    };
  }

  saveRecording(recording: InterviewRecording): void {
    if (!this.props.recordingConsent) {
      throw new Error('Recording consent is required before saving recordings');
    }

    if (!['WEBCAM', 'SCREEN'].includes(recording.type)) {
      throw new Error('Invalid recording type');
    }

    if (recording.status === 'UPLOADED' && (!recording.publicId || !recording.assetId)) {
      throw new Error('Uploaded recording must have valid storage identifiers');
    }

    const recordings = this.props.recordings ?? [];

    const existingIndex = recordings.findIndex((item) => item.type === recording.type);

    if (existingIndex >= 0) {
      recordings[existingIndex] = recording;
    } else {
      recordings.push(recording);
    }

    this.props.recordings = recordings;
  }

  saveAnswer(questionNumber: number, answer: string): void {
    if (this.props.status === 'SUBMITTED' || this.props.status === 'EVALUATED') {
      throw new Error('Submitted interview answers cannot be changed');
    }

    if (!Number.isInteger(questionNumber)) {
      throw new Error('Invalid question number');
    }

    const questionExists = this.props.questions.some(
      (question) => question.questionNumber === questionNumber
    );

    if (!questionExists) {
      throw new Error('Interview question not found');
    }

    if (typeof answer !== 'string' || !answer.trim()) {
      throw new Error('Answer cannot be empty');
    }

    const submittedAt = new Date();

    const existingAnswerIndex = this.props.answers.findIndex(
      (item) => item.questionNumber === questionNumber
    );

    const updatedAnswer: InterviewAnswer = {
      questionNumber,
      answer,
      submittedAt,
    };

    if (existingAnswerIndex >= 0) {
      this.props.answers[existingAnswerIndex] = updatedAnswer;
    } else {
      this.props.answers.push(updatedAnswer);
    }

    if (this.props.status === 'NOT_STARTED') {
      this.props.status = 'IN_PROGRESS';
      this.props.startedAt = submittedAt;
    }

    this.props.currentQuestionNumber = Math.max(
      this.props.currentQuestionNumber,
      Math.min(questionNumber + 1, this.props.questions.length)
    );
  }

  submit(): void {
    if (this.props.status === 'SUBMITTED' || this.props.status === 'EVALUATED') {
      throw new Error('Interview has already been submitted');
    }

    const unansweredQuestions = this.props.questions.filter(
      (question) =>
        !this.props.answers.some(
          (answer) =>
            answer.questionNumber === question.questionNumber && answer.answer.trim().length > 0
        )
    );

    if (unansweredQuestions.length > 0) {
      throw new Error(
        `Please answer all questions before submitting. ${unansweredQuestions.length} question(s) unanswered`
      );
    }

    const submittedAt = new Date();

    this.props.status = 'SUBMITTED';
    this.props.submittedAt = submittedAt;
  }

  evaluate(evaluation: InterviewEvaluation): void {
    if (this.props.status === 'EVALUATED') {
      throw new Error('Interview has already been evaluated');
    }

    if (this.props.status !== 'SUBMITTED') {
      throw new Error('Only submitted interviews can be evaluated');
    }

    if (
      !Number.isFinite(evaluation.totalScore) ||
      evaluation.totalScore < 0 ||
      evaluation.totalScore > 100
    ) {
      throw new Error('Evaluation score must be between 0 and 100');
    }

    const scoredQuestions = this.props.questions.filter(
      (question) => question.type !== 'INTRODUCTION'
    );

    if (evaluation.questionEvaluations.length !== scoredQuestions.length) {
      throw new Error('Evaluation must contain a score for every scored question');
    }

    for (const question of scoredQuestions) {
      const questionEvaluation = evaluation.questionEvaluations.find(
        (item) => item.questionNumber === question.questionNumber
      );

      if (!questionEvaluation) {
        throw new Error(`Evaluation missing for question ${question.questionNumber}`);
      }

      const scores = [
        questionEvaluation.score,
        questionEvaluation.maxScore,
        questionEvaluation.technicalAccuracy,
        questionEvaluation.relevance,
        questionEvaluation.completeness,
      ];

      if (
        scores.some((score) => !Number.isFinite(score) || score < 0 || score > 100) ||
        questionEvaluation.maxScore <= 0 ||
        questionEvaluation.score > questionEvaluation.maxScore
      ) {
        throw new Error(`Invalid evaluation scores for question ${question.questionNumber}`);
      }
    }

    if (!evaluation.summary.trim()) {
      throw new Error('Evaluation summary is required');
    }

    this.props.evaluation = evaluation;
    this.props.totalScore = evaluation.totalScore;
    this.props.evaluatedAt = new Date();
    this.props.status = 'EVALUATED';
  }
}

export interface InterviewRecordingConsent {
  acceptedAt: Date;
  policyVersion: string;
}

export type InterviewRecordingType = 'WEBCAM' | 'SCREEN';

export type InterviewRecordingStatus = 'PENDING' | 'UPLOADED' | 'FAILED';

export interface InterviewRecording {
  type: InterviewRecordingType;
  status: InterviewRecordingStatus;
  assetId?: string;
  publicId?: string;
  resourceType: 'video';
  deliveryType: 'authenticated';
  duration?: number;
  bytes?: number;
  format?: string;
  uploadedAt?: Date;
  failureReason?: string;
}
