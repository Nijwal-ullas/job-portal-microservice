import mongoose, { Schema } from 'mongoose';

const JobMatchSchema = new Schema(
  {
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
    resumeId: {
      type: String,
      required: true,
    },
    analysis: {
      type: Schema.Types.Mixed,
      required: true,
    },
    jobFingerprint: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

JobMatchSchema.index({ workerId: 1, jobId: 1, resumeId: 1 }, { unique: true });

export const JobMatchModel = mongoose.models.JobMatch || mongoose.model('JobMatch', JobMatchSchema);
