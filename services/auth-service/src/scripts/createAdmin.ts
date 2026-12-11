import dotenv from 'dotenv';
import mongoose from 'mongoose';

import { connectDatabase } from '../infrastructure/database/connection.js';
import { MongoUserRepository } from '../infrastructure/repositories/MongoUserRepository.js';
import { BcryptPasswordHasher } from '../infrastructure/security/BcryptPasswordHasher.js';
import { RegisterUser } from '../application/use-cases/RegisterUser.js';

dotenv.config();

const createAdmin = async (): Promise<void> => {
  try {
    const name = process.env.ADMIN_NAME?.trim();
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error('ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD are required');
    }

    if (password.length < 8) {
      throw new Error('Admin password must contain at least 8 characters');
    }

    await connectDatabase();

    const userRepository = new MongoUserRepository();
    const passwordHasher = new BcryptPasswordHasher();

    const existingUser = await userRepository.findByEmail(email);

    if (existingUser) {
      if (existingUser.role === 'ADMIN') {
        console.log('An Admin account with this email already exists.');
        return;
      }

      throw new Error('This email is already registered with another role.');
    }

    const registerUser = new RegisterUser(userRepository, passwordHasher);

    const admin = await registerUser.execute({
      name,
      email,
      password,
      role: 'ADMIN',
    });

    console.log('Admin account created successfully!');
    console.log(`Name: ${admin.name}`);
    console.log(`Email: ${admin.email}`);
    console.log(`Role: ${admin.role}`);
  } catch (error) {
    console.error('Admin creation failed:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

void createAdmin();
