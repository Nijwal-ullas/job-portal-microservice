import mongoose from 'mongoose';

export const connectDatabase = async (): Promise<void> => {
  try {
    const mongoUri = process.env.NOTIFICATION_MONGODB_URI;

    if (!mongoUri) {
      throw new Error('NOTIFICATION_MONGODB_URI is missing from environment variables');
    }

    await mongoose.connect(mongoUri);

    console.log('Notification Service: MongoDB connected successfully');
  } catch (error) {
    console.error('Notification Service: MongoDB connection failed:', error);
    process.exit(1);
  }
};
