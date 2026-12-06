import mongoose, { Schema, type Document } from 'mongoose';

export interface ApplicationDocument extends Document {
  jobId: string;
  recruiterId: string;
  workerId: string;
  resumeUrl: string;
  coverLetter?: string;
  status: 'PENDING' | 'SHORTLISTED' | 'REJECTED' | 'INTERVIEW' | 'SELECTED' | 'WITHDRAWN';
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

applicationSchema.index({ jobId: 1, workerId: 1 }, { unique: true });

export const ApplicationModel = mongoose.model<ApplicationDocument>(
  'Application',
  applicationSchema
);
