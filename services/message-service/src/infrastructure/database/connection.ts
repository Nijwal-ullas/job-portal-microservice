import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI;

    if (!mongoUri) {
      throw new Error('MONGODB_URI is not configured');
    }

    await mongoose.connect(mongoUri);

    console.log('Message Service Database connected');
  } catch (error) {
    console.error('Message Service Database connection failed:', error);
    process.exit(1);
  }
};
