import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.JOB_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('JOB_MONGODB_URI is missing from environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('Job service: MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};
