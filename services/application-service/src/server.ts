import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoApplicationRepository } from './infrastructure/repositories/MongoApplicationRepository.js';
import { HttpJobServiceClient } from './infrastructure/clients/HttpJobServiceClient.js';
import { RabbitMQNotificationPublisher } from './infrastructure/clients/RabbitMQNotificationPublisher.js';
import { HttpProfileServiceClient } from './infrastructure/clients/HttpProfileServiceClient.js';

import { ApplyForJob } from './application/use-cases/ApplyForJob.js';
import { GetWorkerApplications } from './application/use-cases/GetWorkerApplications.js';
import { GetRecruiterApplications } from './application/use-cases/GetRecruiterApplications.js';
import { GetJobApplications } from './application/use-cases/GetJobApplications.js';
import { ChangeApplicationStatus } from './application/use-cases/ChangeApplicationStatus.js';
import { WithdrawApplication } from './application/use-cases/WithdrawApplication.js';
import { GetApplicationById } from './application/use-cases/GetApplicationById.js';
import { GetAllApplicationsForAdmin } from './application/use-cases/GetAllApplicationsForAdmin.js';

import { VerifyInterviewApplicationAccess } from './application/use-cases/VerifyInterviewApplicationAccess.js';
import { VerifyAtsApplicationAccess } from './application/use-cases/VerifyAtsApplicationAccess.js';
import { VerifyRecruiterWorkerAccess } from './application/use-cases/VerifyRecruiterWorkerAccess.js';
import { VerifyMessageApplicationAccess } from './application/use-cases/VerifyMessageApplicationAccess.js';

import { ApplicationController } from './presentation/controllers/ApplicationController.js';
import { InternalApplicationController } from './presentation/controllers/InternalApplicationController.js';

import { authenticate } from './presentation/middlewares/authMiddleware.js';
import { authenticateInternalService } from './presentation/middlewares/authenticateInternalService.js';
import { createApplicationRoutes } from './presentation/routes/ApplicationRoutes.js';
import { createInternalApplicationRoutes } from './presentation/routes/InternalApplicationRoutes.js';
import { errorHandler } from './presentation/middlewares/errorHandler.js';

dotenv.config();

const app = express();

app.use(express.json());

const applicationRepository = new MongoApplicationRepository();
const jobServiceClient = new HttpJobServiceClient();
const notificationPublisher = new RabbitMQNotificationPublisher();
const profileServiceClient = new HttpProfileServiceClient();

const applyForJob = new ApplyForJob(
  applicationRepository,
  jobServiceClient,
  notificationPublisher,
  profileServiceClient
);

const getWorkerApplications = new GetWorkerApplications(applicationRepository);
const getRecruiterApplications = new GetRecruiterApplications(applicationRepository);
const getJobApplications = new GetJobApplications(applicationRepository);

const changeApplicationStatus = new ChangeApplicationStatus(
  applicationRepository,
  jobServiceClient,
  notificationPublisher
);

const withdrawApplication = new WithdrawApplication(applicationRepository);
const getApplicationById = new GetApplicationById(applicationRepository);
const getAllApplicationsForAdmin = new GetAllApplicationsForAdmin(applicationRepository);

const verifyInterviewApplicationAccess = new VerifyInterviewApplicationAccess(
  applicationRepository
);

const verifyAtsApplicationAccess = new VerifyAtsApplicationAccess(applicationRepository);

const verifyRecruiterWorkerAccess = new VerifyRecruiterWorkerAccess(applicationRepository);

const verifyMessageApplicationAccess = new VerifyMessageApplicationAccess(applicationRepository);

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

const internalApplicationController = new InternalApplicationController(
  verifyInterviewApplicationAccess,
  verifyAtsApplicationAccess,
  verifyRecruiterWorkerAccess,
  verifyMessageApplicationAccess
);

const applicationRoutes = createApplicationRoutes(applicationController, authenticate);

const internalApplicationRoutes = createInternalApplicationRoutes(
  internalApplicationController,
  authenticateInternalService
);

app.use('/applications', applicationRoutes);
app.use('/internal', internalApplicationRoutes);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Application Service is running',
  });
});

app.use(errorHandler);

const PORT = process.env.PORT || 4030;

const startServer = async (): Promise<void> => {
  await connectDatabase();
  await notificationPublisher.connect();

  app.listen(PORT, () => {
    console.log(`Application Service running on port ${PORT}`);
  });
};

startServer();
