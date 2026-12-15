import mongoose, { Schema, type Document } from 'mongoose';

export type OtpPurpose = 'REGISTRATION' | 'PASSWORD_RESET';

export interface OtpChallengeDocument extends Document {
  email: string;
  purpose: OtpPurpose;
  otpHash: string;
  expiresAt: Date;
  attempts: number;
  lastSentAt: Date;
  pendingRegistration?: {
    name: string;
    password: string;
    role: 'WORKER' | 'RECRUITER';
  } | null;
}

const otpChallengeSchema = new Schema<OtpChallengeDocument>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    purpose: {
      type: String,
      enum: ['REGISTRATION', 'PASSWORD_RESET'],
      required: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastSentAt: {
      type: Date,
      required: true,
    },
    pendingRegistration: {
      type: {
        name: {
          type: String,
          required: true,
        },
        password: {
          type: String,
          required: true,
        },
        role: {
          type: String,
          enum: ['WORKER', 'RECRUITER'],
          required: true,
        },
      },
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

otpChallengeSchema.index({ email: 1, purpose: 1 }, { unique: true });

otpChallengeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OtpChallengeModel = mongoose.model<OtpChallengeDocument>(
  'OtpChallenge',
  otpChallengeSchema
);
