import mongoose, { Schema, type Document } from 'mongoose';

export interface UserDocument extends Document {
  name: string;
  email: string;
  password: string;
  role: 'WORKER' | 'RECRUITER' | 'ADMIN';
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  suspensionReason?: string;
}

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['WORKER', 'RECRUITER', 'ADMIN'],
      required: true,
      default: 'WORKER',
    },
    accountStatus: {
      type: String,
      enum: ['ACTIVE', 'SUSPENDED'],
      default: 'ACTIVE',
      required: true,
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index(
  { role: 1 },
  {
    unique: true,
    partialFilterExpression: { role: 'ADMIN' },
    name: 'only_one_admin',
  }
);

export const UserModel = mongoose.model<UserDocument>('User', userSchema);
