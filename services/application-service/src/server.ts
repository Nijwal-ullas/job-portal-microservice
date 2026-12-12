import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoApplicationRepository } from './infrastructure/repositories/MongoApplicationRepository.js';
import { HttpJobServiceClient } from './infrastructure/clients/HttpJobServiceClient.js';

import { ApplyForJob } from './application/use-cases/ApplyForJob.js';
import { GetWorkerApplications } from './application/use-cases/GetWorkerApplications.js';
import { GetRecruiterApplications } from './application/use-cases/GetRecruiterApplications.js';
import { GetJobApplications } from './application/use-cases/GetJobApplications.js';
import { ChangeApplicationStatus } from './application/use-cases/ChangeApplicationStatus.js';
import { WithdrawApplication } from './application/use-cases/WithdrawApplication.js';
import { GetApplicationById } from './application/use-cases/GetApplicationById.js';
import { GetAllApplicationsForAdmin } from './application/use-cases/GetAllApplicationsForAdmin.js';

import { ApplicationController } from './presentation/controllers/ApplicationController.js';
import { authenticate } from './presentation/middlewares/authMiddleware.js';
import { createApplicationRoutes } from './presentation/routes/ApplicationRoutes.js';
import { errorHandler } from './presentation/middlewares/errorHandler.js';

dotenv.config();

const app = express();

app.use(express.json());

const applicationRepository = new MongoApplicationRepository();
const jobServiceClient = new HttpJobServiceClient();

const applyForJob = new ApplyForJob(applicationRepository, jobServiceClient);

const getWorkerApplications = new GetWorkerApplications(applicationRepository);
const getRecruiterApplications = new GetRecruiterApplications(applicationRepository);
const getJobApplications = new GetJobApplications(applicationRepository);
const changeApplicationStatus = new ChangeApplicationStatus(applicationRepository);
const withdrawApplication = new WithdrawApplication(applicationRepository);
const getApplicationById = new GetApplicationById(applicationRepository);
const getAllApplicationsForAdmin = new GetAllApplicationsForAdmin(applicationRepository);

const applicationController = new ApplicationController(
  applyForJob,
  getWorkerApplications,
  getRecruiterApplications,
  getJobApplications,
  changeApplicationStatus,
  withdrawApplication,
  getApplicationById,
  getAllApplicationsForAdmin
);

const applicationRoutes = createApplicationRoutes(applicationController, authenticate);

app.use('/applications', applicationRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 4030;

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Application Service is running',
  });
});

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Application Service running on port ${PORT}`);
  });
};

startServer();
