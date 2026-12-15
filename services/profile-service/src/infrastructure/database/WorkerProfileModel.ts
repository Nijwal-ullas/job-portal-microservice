import mongoose, { Schema, type Document } from 'mongoose';

export interface WorkerProfileDocument extends Document {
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

const workerProfileSchema = new Schema<WorkerProfileDocument>(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    professionalTitle: {
      type: String,
      required: true,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    experience: {
      type: Number,
      required: true,
      min: 0,
    },
    education: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    bio: {
      type: String,
      required: true,
    },
    resumeUrl: {
      type: String,
    },
    atsResumeId: {
      type: String,
    },
  },
  { timestamps: true }
);

export const WorkerProfileModel = mongoose.model<WorkerProfileDocument>(
  'WorkerProfile',
  workerProfileSchema
);
