import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.AI_INTERVIEW_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('AI_INTERVIEW_MONGODB_URI is not configured');
    }

    await mongoose.connect(mongoUri);

    console.log('AI Interview Service: MongoDB connected successfully');
  } catch (error) {
    console.error('AI Interview Service: MongoDB connection failed', error);
    process.exit(1);
  }
};
