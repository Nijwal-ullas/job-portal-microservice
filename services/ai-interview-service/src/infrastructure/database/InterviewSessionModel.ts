import mongoose, { Schema, type Document } from 'mongoose';

import type {
  InterviewQuestion,
  InterviewAnswer,
  InterviewSessionStatus,
  InterviewEvaluation,
  InterviewQuestionEvaluation,
  InterviewRecordingConsent,
  InterviewRecording,
} from '../../domain/entities/InterviewSession.js';

export interface InterviewSessionDocument extends Document {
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
  recordings: InterviewRecording[];
  createdAt: Date;
  updatedAt: Date;
}

const interviewQuestionSchema = new Schema<InterviewQuestion>(
  {
    questionNumber: {
      type: Number,
      required: true,
    },
    question: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['INTRODUCTION', 'THEORY', 'CODING', 'PRACTICAL', 'PROBLEM_SOLVING'],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ['EASY', 'MEDIUM', 'HARD'],
      required: true,
    },
    expectedSkills: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const interviewAnswerSchema = new Schema<InterviewAnswer>(
  {
    questionNumber: {
      type: Number,
      required: true,
    },
    answer: {
      type: String,
      default: '',
    },
    submittedAt: Date,
  },
  { _id: false }
);

const questionEvaluationSchema = new Schema<InterviewQuestionEvaluation>(
  {
    questionNumber: {
      type: Number,
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    maxScore: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
    },
    technicalAccuracy: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    relevance: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    completeness: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    feedback: {
      type: String,
      required: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
  },
  { _id: false }
);

const interviewEvaluationSchema = new Schema<InterviewEvaluation>(
  {
    totalScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    summary: {
      type: String,
      required: true,
    },
    overallStrengths: {
      type: [String],
      default: [],
    },
    areasForImprovement: {
      type: [String],
      default: [],
    },
    questionEvaluations: {
      type: [questionEvaluationSchema],
      required: true,
    },
  },
  { _id: false }
);

const interviewRecordingConsentSchema = new Schema<InterviewRecordingConsent>(
  {
    acceptedAt: {
      type: Date,
      required: true,
    },
    policyVersion: {
      type: String,
      required: true,
    },
  },
  { _id: false }
);

const interviewRecordingSchema = new Schema<InterviewRecording>(
  {
    type: {
      type: String,
      enum: ['WEBCAM', 'SCREEN'],
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'UPLOADED', 'FAILED'],
      required: true,
      default: 'PENDING',
    },
    assetId: String,
    publicId: String,
    resourceType: {
      type: String,
      enum: ['video'],
      required: true,
      default: 'video',
    },
    deliveryType: {
      type: String,
      enum: ['authenticated'],
      required: true,
      default: 'authenticated',
    },
    duration: {
      type: Number,
      min: 0,
    },
    bytes: {
      type: Number,
      min: 0,
    },
    format: String,
    uploadedAt: Date,
    failureReason: String,
  },
  { _id: false }
);

const interviewSessionSchema = new Schema<InterviewSessionDocument>(
  {
    applicationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    workerId: {
      type: String,
      required: true,
      index: true,
    },
    jobId: {
      type: String,
      required: true,
      index: true,
    },
    recruiterId: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'EVALUATED'],
      default: 'NOT_STARTED',
    },
    questions: {
      type: [interviewQuestionSchema],
      required: true,
    },
    answers: {
      type: [interviewAnswerSchema],
      default: [],
    },
    currentQuestionNumber: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    startedAt: Date,
    submittedAt: Date,
    evaluatedAt: Date,
    totalScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    evaluation: {
      type: interviewEvaluationSchema,
      required: false,
    },
    recordingConsent: {
      type: interviewRecordingConsentSchema,
      required: false,
    },
    recordings: {
      type: [interviewRecordingSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const InterviewSessionModel = mongoose.model<InterviewSessionDocument>(
  'InterviewSession',
  interviewSessionSchema
);
