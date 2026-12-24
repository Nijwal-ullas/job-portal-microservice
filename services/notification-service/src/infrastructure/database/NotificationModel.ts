import mongoose, { Schema, type Model } from 'mongoose';
import type { Notification, NotificationType } from '../../domain/entities/Notification.js';

const notificationSchema = new Schema<Notification>(
  {
    eventId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: String,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        'APPLICATION_SUBMITTED',
        'APPLICATION_STATUS_CHANGED',
        'NEW_APPLICATION',
        'MESSAGE_RECEIVED',
        'RECRUITER_APPROVAL_REQUESTED',
        'RECRUITER_APPROVED',
        'RECRUITER_REJECTED',
      ] satisfies NotificationType[],
    },
    referenceType: {
      type: String,
      enum: ['APPLICATION', 'CONVERSATION', 'RECRUITER_PROFILE'],
    },
    referenceId: {
      type: String,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationSchema.index({ userId: 1, eventId: 1 }, { unique: true });

notificationSchema.index({ userId: 1, createdAt: -1 });

export const NotificationModel: Model<Notification> =
  mongoose.models.Notification || mongoose.model<Notification>('Notification', notificationSchema);
