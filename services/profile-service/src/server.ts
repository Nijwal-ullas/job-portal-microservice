import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoWorkerProfileRepository } from './infrastructure/repositories/MongoWorkerProfileRepository.js';

import { CreateWorkerProfile } from './application/use-cases/CreateWorkerProfile.js';
import { GetWorkerProfile } from './application/use-cases/GetWorkerProfile.js';
import { UpdateWorkerProfile } from './application/use-cases/UpdateWorkerProfile.js';

import { WorkerProfileController } from './presentation/controllers/WorkerProfileController.js';
import { createWorkerProfileRoutes } from './presentation/routes/WorkerProfileRoutes.js';
import { authenticate } from './presentation/middlewares/authenticate.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4013;

app.use(express.json());

const workerProfileRepository = new MongoWorkerProfileRepository();

const createWorkerProfile = new CreateWorkerProfile(workerProfileRepository);

const getWorkerProfile = new GetWorkerProfile(workerProfileRepository);

const updateWorkerProfile = new UpdateWorkerProfile(workerProfileRepository);

const workerProfileController = new WorkerProfileController(
  createWorkerProfile,
  getWorkerProfile,
  updateWorkerProfile
);

app.use('/worker-profiles', createWorkerProfileRoutes(workerProfileController, authenticate));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Profile Service is running',
  });
});

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Profile Service running on port ${PORT}`);
  });
};

startServer();
