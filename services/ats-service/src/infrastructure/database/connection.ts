import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.ATS_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('ATS_MONGODB_URI is missing from environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('ATS Service: MongoDB connected successfully');
  } catch (error) {
    console.error('ATS MongoDB connection failed:', error);
    process.exit(1);
  }
};
