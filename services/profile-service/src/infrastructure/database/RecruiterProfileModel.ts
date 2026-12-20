import mongoose, { Schema, type Document } from 'mongoose';

import type {
  RecruiterApprovalStatus,
  RecruiterVerificationStatus,
  RecruiterVerificationDocumentType,
} from '../../domain/entities/RecruiterProfile.js';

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
  approvalStatus: RecruiterApprovalStatus;

  companyRegistrationNumber?: string;
  verificationStatus: RecruiterVerificationStatus;

  verificationDocuments: {
    documentType: RecruiterVerificationDocumentType;
    storageKey: string;
    originalName: string;
    mimeType: string;
    size: number;
    uploadedAt: Date;
  }[];

  approvalReviewHistory: {
    reviewedBy: string;
    previousStatus: RecruiterApprovalStatus;
    newStatus: RecruiterApprovalStatus;
    reason?: string;
    reviewedAt: Date;
  }[];
}

const verificationDocumentSchema = new Schema(
  {
    documentType: {
      type: String,
      enum: ['COMPANY_REGISTRATION', 'RECRUITER_AUTHORIZATION'],
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    uploadedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

const approvalReviewSchema = new Schema(
  {
    reviewedBy: {
      type: String,
      required: true,
    },
    previousStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      required: true,
    },
    newStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      required: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    reviewedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { _id: false }
);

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

    companyRegistrationNumber: {
      type: String,
      trim: true,
    },
    verificationStatus: {
      type: String,
      enum: ['NOT_SUBMITTED', 'SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED', 'VERIFIED'],
      default: 'NOT_SUBMITTED',
    },
    verificationDocuments: {
      type: [verificationDocumentSchema],
      default: [],
    },
    approvalReviewHistory: {
      type: [approvalReviewSchema],
      default: [],
    },
  },
  { timestamps: true }
);

export const RecruiterProfileModel = mongoose.model<RecruiterProfileDocument>(
  'RecruiterProfile',
  recruiterProfileSchema
);
