import dotenv from 'dotenv';
import mongoose from 'mongoose';

import { connectDatabase } from '../infrastructure/database/connection.js';
import { UserModel } from '../infrastructure/database/UserModel.js';

dotenv.config();

const verifyAdminIndex = async (): Promise<void> => {
  try {
    await connectDatabase();

    await UserModel.createIndexes();

    const indexes = await UserModel.collection.indexes();

    console.log('\nUser collection indexes:');
    console.log(JSON.stringify(indexes, null, 2));

    const adminIndex = indexes.find((index) => index.name === 'only_one_admin');

    if (adminIndex) {
      console.log('\nSUCCESS: Single-Admin index exists.');
    } else {
      throw new Error('Single-Admin index was not found.');
    }
  } catch (error) {
    console.error('Index verification failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

void verifyAdminIndex();
