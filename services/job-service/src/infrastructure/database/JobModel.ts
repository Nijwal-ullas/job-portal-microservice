import mongoose, { Schema, type Document } from 'mongoose';

export interface JobDocument extends Document {
  recruiterId: string;
  title: string;
  description: string;
  location: string;
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  experienceMin: number;
  experienceMax: number;
  salaryMin?: number;
  salaryMax?: number;
  skills: string[];
  openings: number;
  status: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  isArchived: boolean;
  archivedAt?: Date;
  archivedBy?: string;
  archiveReason?: string;
}

const jobSchema = new Schema<JobDocument>(
  {
    recruiterId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    employmentType: {
      type: String,
      enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'],
      required: true,
    },
    workMode: {
      type: String,
      enum: ['ONSITE', 'REMOTE', 'HYBRID'],
      required: true,
    },
    experienceMin: { type: Number, required: true, min: 0 },
    experienceMax: { type: Number, required: true, min: 0 },
    salaryMin: { type: Number, min: 0 },
    salaryMax: { type: Number, min: 0 },
    skills: [{ type: String, trim: true }],
    openings: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ['DRAFT', 'PUBLISHED', 'CLOSED'],
      default: 'DRAFT',
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    archivedAt: {
      type: Date,
      default: undefined,
    },
    archivedBy: {
      type: String,
      default: undefined,
    },
    archiveReason: {
      type: String,
      trim: true,
      default: undefined,
    },
  },
  { timestamps: true }
);

export const JobModel = mongoose.model<JobDocument>('Job', jobSchema);
