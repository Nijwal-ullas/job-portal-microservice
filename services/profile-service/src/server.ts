import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoWorkerProfileRepository } from './infrastructure/repositories/MongoWorkerProfileRepository.js';
import { MongoRecruiterProfileRepository } from './infrastructure/repositories/MongoRecruiterProfileRepository.js';
import { CloudinaryResumeStorage } from './infrastructure/storage/CloudinaryResumeStorage.js';
import { CloudinaryRecruiterDocumentStorage } from './infrastructure/storage/CloudinaryRecruiterDocumentStorage.js';
import { HttpAdminDirectory } from './infrastructure/clients/HttpAdminDirectory.js';
import { RabbitMQNotificationPublisher } from './infrastructure/clients/RabbitMQNotificationPublisher.js';
import { HttpApplicantAccessVerifier } from './infrastructure/clients/HttpApplicantAccessVerifier.js';

import { CreateWorkerProfile } from './application/use-cases/CreateWorkerProfile.js';
import { GetWorkerProfile } from './application/use-cases/GetWorkerProfile.js';
import { UpdateWorkerProfile } from './application/use-cases/UpdateWorkerProfile.js';
import { CreateRecruiterProfile } from './application/use-cases/CreateRecruiterProfile.js';
import { GetRecruiterProfile } from './application/use-cases/GetRecruiterProfile.js';
import { UpdateRecruiterProfile } from './application/use-cases/UpdateRecruiterProfile.js';
import { GetPublicRecruiterProfile } from './application/use-cases/GetPublicRecruiterProfile.js';
import { UploadWorkerResume } from './application/use-cases/UploadWorkerResume.js';
import { GetAllRecruiterProfiles } from './application/use-cases/GetAllRecruiterProfiles.js';
import { UpdateRecruiterApprovalStatus } from './application/use-cases/UpdateRecruiterApprovalStatus.js';
import { UploadRecruiterVerificationDocument } from './application/use-cases/UploadRecruiterVerificationDocument.js';
import { GetRecruiterVerificationDetails } from './application/use-cases/GetRecruiterVerificationDetails.js';
import { GetRecruiterVerificationDocumentUrl } from './application/use-cases/GetRecruiterVerificationDocumentUrl.js';
import { GetWorkerProfileForRecruiter } from './application/use-cases/GetWorkerProfileForRecruiter.js';

import { WorkerProfileController } from './presentation/controllers/WorkerProfileController.js';
import { RecruiterProfileController } from './presentation/controllers/RecruiterProfileController.js';
import { createWorkerProfileRoutes } from './presentation/routes/WorkerProfileRoutes.js';
import { createRecruiterProfileRoutes } from './presentation/routes/RecruiterProfileRoutes.js';
import { authenticate } from './presentation/middlewares/authenticate.js';
import { AdminProfileController } from './presentation/controllers/AdminProfileController.js';
import { createAdminProfileRoutes } from './presentation/routes/AdminProfileRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4020;

app.use(express.json());

const workerProfileRepository = new MongoWorkerProfileRepository();
const createWorkerProfile = new CreateWorkerProfile(workerProfileRepository);
const getWorkerProfile = new GetWorkerProfile(workerProfileRepository);
const updateWorkerProfile = new UpdateWorkerProfile(workerProfileRepository);
const resumeStorage = new CloudinaryResumeStorage();
const uploadWorkerResume = new UploadWorkerResume(workerProfileRepository, resumeStorage);
const applicantAccessVerifier = new HttpApplicantAccessVerifier();
const getWorkerProfileForRecruiter = new GetWorkerProfileForRecruiter(
  applicantAccessVerifier,
  getWorkerProfile
);

const workerProfileController = new WorkerProfileController(
  createWorkerProfile,
  getWorkerProfile,
  updateWorkerProfile,
  uploadWorkerResume,
  getWorkerProfileForRecruiter
);

app.use('/worker-profiles', createWorkerProfileRoutes(workerProfileController, authenticate));

const recruiterProfileRepository = new MongoRecruiterProfileRepository();
const adminDirectory = new HttpAdminDirectory();
const notificationPublisher = new RabbitMQNotificationPublisher();
const recruiterDocumentStorage = new CloudinaryRecruiterDocumentStorage();

const uploadRecruiterVerificationDocument = new UploadRecruiterVerificationDocument(
  recruiterProfileRepository,
  recruiterDocumentStorage
);

const createRecruiterProfile = new CreateRecruiterProfile(
  recruiterProfileRepository,
  adminDirectory,
  notificationPublisher
);

const getRecruiterProfile = new GetRecruiterProfile(recruiterProfileRepository);
const updateRecruiterProfile = new UpdateRecruiterProfile(recruiterProfileRepository);
const getPublicRecruiterProfile = new GetPublicRecruiterProfile(recruiterProfileRepository);

const recruiterProfileController = new RecruiterProfileController(
  createRecruiterProfile,
  getRecruiterProfile,
  updateRecruiterProfile,
  getPublicRecruiterProfile,
  uploadRecruiterVerificationDocument
);

app.use(
  '/recruiter-profiles',
  createRecruiterProfileRoutes(recruiterProfileController, authenticate)
);

const getAllRecruiterProfiles = new GetAllRecruiterProfiles(recruiterProfileRepository);

const updateRecruiterApprovalStatus = new UpdateRecruiterApprovalStatus(
  recruiterProfileRepository,
  notificationPublisher
);

const getRecruiterVerificationDetails = new GetRecruiterVerificationDetails(
  recruiterProfileRepository
);

const getRecruiterVerificationDocumentUrl = new GetRecruiterVerificationDocumentUrl(
  recruiterProfileRepository,
  recruiterDocumentStorage
);

const adminProfileController = new AdminProfileController(
  getAllRecruiterProfiles,
  updateRecruiterApprovalStatus,
  getWorkerProfile,
  getRecruiterVerificationDetails,
  getRecruiterVerificationDocumentUrl
);

app.use('/admin', createAdminProfileRoutes(adminProfileController, authenticate));

app.get('/internal/recruiters/:userId/approval-status', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const suppliedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || suppliedSecret !== internalSecret) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized internal service request',
      });
      return;
    }

    const userId = String(req.params.userId);

    const profile = await recruiterProfileRepository.findByUserId(userId);

    if (!profile) {
      res.status(404).json({
        success: false,
        message: 'Recruiter profile not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        userId: profile.userId,
        approvalStatus: profile.approvalStatus,
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to verify recruiter approval status',
    });
  }
});

app.get('/internal/recruiters/:userId/details', async (req, res) => {
  try {
    const internalSecret = process.env.INTERNAL_SERVICE_SECRET;
    const suppliedSecret = req.headers['x-internal-service-secret'];

    if (!internalSecret || suppliedSecret !== internalSecret) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized internal service request',
      });
      return;
    }

    const userId = String(req.params.userId);

    const profile = await recruiterProfileRepository.findByUserId(userId);

    if (!profile) {
      res.status(404).json({
        success: false,
        message: 'Recruiter profile not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        userId: profile.userId,
        recruiterName: profile.recruiterName,
        companyName: profile.companyName,
      },
    });
  } catch {
    res.status(500).json({
      success: false,
      message: 'Unable to retrieve recruiter details',
    });
  }
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Profile Service is running',
  });
});

const startServer = async (): Promise<void> => {
  await connectDatabase();
  await notificationPublisher.connect();

  app.listen(PORT, () => {
    console.log(`Profile Service running on port ${PORT}`);
  });
};

startServer();
