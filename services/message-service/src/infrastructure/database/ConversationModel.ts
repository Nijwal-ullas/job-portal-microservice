import mongoose, { Schema, type Document, type Model } from 'mongoose';

export interface IConversationDocument extends Document {
  applicationId: string;
  jobId: string;
  workerId: string;
  recruiterId: string;
  lastMessage?: string;
  lastMessageAt?: Date;
  status: 'ACTIVE' | 'CLOSED';
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversationDocument>(
  {
    applicationId: {
      type: String,
      required: true,
      index: true,
    },
    jobId: {
      type: String,
      required: true,
      index: true,
    },
    workerId: {
      type: String,
      required: true,
    },
    recruiterId: {
      type: String,
      required: true,
    },
    lastMessage: {
      type: String,
      trim: true,
    },
    lastMessageAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'CLOSED'],
      default: 'ACTIVE',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ workerId: 1, recruiterId: 1 }, { unique: true });

conversationSchema.index({ workerId: 1, lastMessageAt: -1 });
conversationSchema.index({ recruiterId: 1, lastMessageAt: -1 });

export const ConversationModel: Model<IConversationDocument> =
  mongoose.models.Conversation ||
  mongoose.model<IConversationDocument>('Conversation', conversationSchema);
