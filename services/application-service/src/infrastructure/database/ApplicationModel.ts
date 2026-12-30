import mongoose, { Schema, type Document } from 'mongoose';

export interface ApplicationDocument extends Document {
  jobId: string;
  recruiterId: string;
  workerId: string;
  resumeUrl: string;
  atsResumeId?: string;
  coverLetter?: string;
  status: 'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';
  createdAt: Date;
  updatedAt: Date;
}

const applicationSchema = new Schema<ApplicationDocument>(
  {
    jobId: {
      type: String,
      required: true,
    },
    recruiterId: {
      type: String,
      required: true,
    },
    workerId: {
      type: String,
      required: true,
    },
    resumeUrl: {
      type: String,
      required: true,
    },
    atsResumeId: {
      type: String,
    },
    coverLetter: {
      type: String,
    },
    status: {
      type: String,
      enum: ['PENDING', 'SHORTLISTED', 'REJECTED', 'INTERVIEW', 'SELECTED', 'WITHDRAWN'],
      default: 'PENDING',
    },
  },
  {
    timestamps: true,
  }
);

applicationSchema.index(
  { workerId: 1, jobId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ['PENDING', 'SHORTLISTED', 'REJECTED', 'INTERVIEW', 'SELECTED'] },
    },
  }
);

applicationSchema.index({ recruiterId: 1, workerId: 1 });

export const ApplicationModel = mongoose.model<ApplicationDocument>(
  'Application',
  applicationSchema
);
