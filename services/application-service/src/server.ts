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
import { CloseJobApplications } from './application/use-cases/CloseJobApplications.js';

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
const changeApplicationStatus = new ChangeApplicationStatus(
  applicationRepository,
  jobServiceClient
);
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

const closeJobApplications = new CloseJobApplications(applicationRepository);

app.post('/internal/jobs/:jobId/close-applications', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(403).json({
        success: false,
        message: 'Internal service authorization failed',
      });
      return;
    }

    const jobId = req.params.jobId;
    const { recruiterId } = req.body as {
      recruiterId?: string;
    };

    if (typeof jobId !== 'string' || !recruiterId?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Job ID and recruiter ID are required',
      });
      return;
    }

    const rejectedCount = await closeJobApplications.execute({
      jobId,
      recruiterId,
    });

    res.status(200).json({
      success: true,
      message: 'Job applications processed successfully',
      data: {
        rejectedCount,
      },
    });
  } catch (error) {
    console.error('Close job applications error:', error);

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Unable to process job applications',
    });
  }
});

app.post('/internal/applications/:applicationId/interview-access', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(403).json({
        success: false,
        message: 'Internal service authorization failed',
      });
      return;
    }

    const applicationId = req.params.applicationId;

    const { workerId } = req.body as {
      workerId?: string;
    };

    if (typeof applicationId !== 'string' || !workerId?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Application ID and worker ID are required',
      });
      return;
    }

    const application = await applicationRepository.findById(applicationId);

    if (!application || application.workerId !== workerId) {
      res.status(404).json({
        success: false,
        message: 'Application not found or access denied',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        authorized: true,
        applicationId: application.id,
        workerId: application.workerId,
        jobId: application.jobId,
        recruiterId: application.recruiterId,
        applicationStatus: application.status,
      },
    });
  } catch (error) {
    console.error('Interview application verification error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to verify interview application',
    });
  }
});

const applicationRoutes = createApplicationRoutes(applicationController, authenticate);

app.post('/internal/applications/:applicationId/ats-access', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(403).json({
        success: false,
        message: 'Internal service authorization failed',
      });
      return;
    }

    const applicationId = req.params.applicationId;
    const { recruiterId, atsResumeId } = req.body as {
      recruiterId?: string;
      atsResumeId?: string;
    };

    if (typeof applicationId !== 'string' || !recruiterId || !atsResumeId) {
      res.status(400).json({
        success: false,
        message: 'Application ID, recruiter ID and ATS resume ID are required',
      });
      return;
    }

    const application = await applicationRepository.findById(applicationId);

    if (
      !application ||
      application.recruiterId !== recruiterId ||
      application.atsResumeId !== atsResumeId
    ) {
      res.status(404).json({
        success: false,
        message: 'Application or ATS access not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        authorized: true,
        workerId: application.workerId,
      },
    });
  } catch (error) {
    console.error('ATS access verification error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to verify ATS access',
    });
  }
});

app.get('/internal/recruiters/:recruiterId/workers/:workerId/access', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(403).json({
        success: false,
        message: 'Internal service authorization failed',
      });
      return;
    }

    const recruiterId = req.params.recruiterId;
    const workerId = req.params.workerId;

    if (
      typeof recruiterId !== 'string' ||
      typeof workerId !== 'string' ||
      !recruiterId ||
      !workerId
    ) {
      res.status(400).json({
        success: false,
        message: 'Recruiter ID and worker ID are required',
      });
      return;
    }

    const applications = await applicationRepository.findByRecruiterId(recruiterId);

    const hasApplied = applications.some((application) => application.workerId === workerId);

    if (!hasApplied) {
      res.status(404).json({
        success: false,
        message: 'No application found for this worker and recruiter',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        authorized: true,
      },
    });
  } catch (error) {
    console.error('Worker profile access verification error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to verify worker profile access',
    });
  }
});

app.post('/internal/applications/:applicationId/message-access', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const providedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || providedSecret !== internalSecret) {
      res.status(403).json({
        success: false,
        message: 'Internal service authorization failed',
      });
      return;
    }

    const applicationId = req.params.applicationId;

    const { userId } = req.body as {
      userId?: string;
    };

    if (typeof applicationId !== 'string' || !userId?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Application ID and user ID are required',
      });
      return;
    }

    const application = await applicationRepository.findById(applicationId);

    if (!application) {
      res.status(404).json({
        success: false,
        message: 'Application not found',
      });
      return;
    }

    const isWorker = application.workerId === userId;
    const isRecruiter = application.recruiterId === userId;

    if (!isWorker && !isRecruiter) {
      res.status(403).json({
        success: false,
        message: 'You are not a participant in this application',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        authorized: true,
        applicationId: application.id,
        jobId: application.jobId,
        workerId: application.workerId,
        recruiterId: application.recruiterId,
        applicationStatus: application.status,
      },
    });
  } catch (error) {
    console.error('Message application access verification error:', error);

    res.status(500).json({
      success: false,
      message: 'Unable to verify message application access',
    });
  }
});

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
