import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.PROFILE_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('PROFILE_MONGODB_URI is missing from environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('Profile Service: MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};
