import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.APPLICATION_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('APPLICATION_MONGODB_URI is missing from environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('Application Service: MongoDB connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};
