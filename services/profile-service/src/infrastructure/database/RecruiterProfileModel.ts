import mongoose, { Schema, type Document } from 'mongoose';

export interface RecruiterProfileDocument extends Document {
  userId: string;
  companyName: string;
  recruiterName: string;
  companyEmail: string;
  phone: string;
  website?: string;
  industry: string;
  description: string;
  location: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
}

const recruiterProfileSchema = new Schema<RecruiterProfileDocument>(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    recruiterName: {
      type: String,
      required: true,
      trim: true,
    },
    companyEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    website: {
      type: String,
    },
    industry: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
    },
  },
  { timestamps: true }
);

export const RecruiterProfileModel = mongoose.model<RecruiterProfileDocument>(
  'RecruiterProfile',
  recruiterProfileSchema
);
