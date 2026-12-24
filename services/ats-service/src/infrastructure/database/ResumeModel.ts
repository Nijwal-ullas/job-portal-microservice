import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const analysisSchema = new Schema(
  {
    candidateName: { type: String, default: null },
    email: { type: String, default: null },
    phone: { type: String, default: null },
    professionalSummary: { type: String, default: '' },
    skills: { type: [String], default: [] },
    education: { type: [String], default: [] },
    experience: { type: [String], default: [] },
    projects: { type: [String], default: [] },
    certifications: { type: [String], default: [] },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    missingInformation: { type: [String], default: [] },
    improvementSuggestions: { type: [String], default: [] },
  },
  { _id: false }
);

const scoreSchema = new Schema(
  {
    totalScore: { type: Number, required: true, min: 0, max: 100 },
    breakdown: {
      contactInformation: { type: Number, required: true },
      professionalSummary: { type: Number, required: true },
      skills: { type: Number, required: true },
      experience: { type: Number, required: true },
      education: { type: Number, required: true },
      projects: { type: Number, required: true },
      certifications: { type: Number, required: true },
    },
  },
  { _id: false }
);

const resumeSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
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
    fileUrl: {
      type: String,
      required: false,
    },
    extractedText: {
      type: String,
      required: true,
    },
    analysis: {
      type: analysisSchema,
      default: undefined,
    },
    atsScore: {
      type: scoreSchema,
      default: undefined,
    },
  },
  {
    timestamps: true,
  }
);

resumeSchema.index({ userId: 1, createdAt: -1 });

export type ResumeDocument = InferSchemaType<typeof resumeSchema>;

export const ResumeModel = mongoose.models.Resume || mongoose.model('Resume', resumeSchema);
