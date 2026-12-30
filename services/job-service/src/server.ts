import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoJobRepository } from './infrastructure/repositories/MongoJobRepository.js';

import { CreateJob } from './application/use-cases/CreateJob.js';
import { GetJobById } from './application/use-cases/GetJobById.js';
import { GetAllJobs } from './application/use-cases/GetAllJobs.js';
import { GetRecruiterJobs } from './application/use-cases/GetRecruiterJobs.js';
import { UpdateJob } from './application/use-cases/UpdateJob.js';
import { ChangeJobStatus } from './application/use-cases/ChangeJobStatus.js';
import { DeleteJob } from './application/use-cases/DeleteJob.js';
import { GetAllJobsForAdmin } from './application/use-cases/GetAllJobsForAdmin.js';
import { AdminChangeJobStatus } from './application/use-cases/AdminChangeJobStatus.js';
import { AdminArchiveJob } from './application/use-cases/AdminArchiveJob.js';
import { AdminRestoreJob } from './application/use-cases/AdminRestoreJob.js';

import { JobController } from './presentation/controllers/JobController.js';
import { InternalJobController } from './presentation/controllers/InternalJobController.js';

import { authenticate } from './presentation/middlewares/authenticate.js';
import { authenticateInternalService } from './presentation/middlewares/authenticateInternalService.js';

import { createJobRoutes } from './presentation/routes/JobRoutes.js';
import { createInternalJobRoutes } from './presentation/routes/InternalJobRoutes.js';

dotenv.config();

const app = express();

app.use(express.json());

const jobRepository = new MongoJobRepository();

const createJob = new CreateJob(jobRepository);
const getJobById = new GetJobById(jobRepository);
const getAllJobs = new GetAllJobs(jobRepository);
const getRecruiterJobs = new GetRecruiterJobs(jobRepository);
const updateJob = new UpdateJob(jobRepository);
const changeJobStatus = new ChangeJobStatus(jobRepository);
const deleteJob = new DeleteJob(jobRepository);
const getAllJobsForAdmin = new GetAllJobsForAdmin(jobRepository);
const adminChangeJobStatus = new AdminChangeJobStatus(jobRepository);
const adminArchiveJob = new AdminArchiveJob(jobRepository);
const adminRestoreJob = new AdminRestoreJob(jobRepository);

const jobController = new JobController(
  createJob,
  getJobById,
  getAllJobs,
  getRecruiterJobs,
  updateJob,
  changeJobStatus,
  deleteJob,
  getAllJobsForAdmin,
  adminChangeJobStatus,
  adminArchiveJob,
  adminRestoreJob
);

const internalJobController = new InternalJobController(getJobById);

const jobRoutes = createJobRoutes(jobController, authenticate);

const internalJobRoutes = createInternalJobRoutes(
  internalJobController,
  authenticateInternalService
);

app.use('/jobs', jobRoutes);
app.use('/internal/jobs', internalJobRoutes);

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Job Service is running',
  });
});

const PORT = process.env.PORT || 4025;

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Job Service running on port ${PORT}`);
  });
};

startServer();
