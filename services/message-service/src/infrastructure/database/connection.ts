import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MESSAGE_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('MESSAGE_MONGODB_URI is not configured');
    }

    await mongoose.connect(mongoUri);

    console.log('Message Service Database connected');
  } catch (error) {
    console.error('Message Service Database connection failed:', error);
    process.exit(1);
  }
};
