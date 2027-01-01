import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoResumeRepository } from './infrastructure/repositories/MongoResumeRepository.js';
import { ResumeParser } from './infrastructure/parsers/ResumeParser.js';
import { GeminiResumeAnalyzer } from './infrastructure/ai/GeminiResumeAnalyzer.js';
import { GeminiJobMatcher } from './infrastructure/ai/GeminiJobMatcher.js';
import { HttpJobServiceClient } from './infrastructure/clients/HttpJobServiceClient.js';
import { MongoJobMatchRepository } from './infrastructure/repositories/MongoJobMatchRepository.js';
import { HttpProfileServiceClient } from './infrastructure/clients/HttpProfileServiceClient.js';
import { HttpApplicationServiceClient } from './infrastructure/clients/HttpApplicationServiceClient.js';
import { CloudinaryResumeStorage } from './infrastructure/storage/CloudinaryResumeStorage.js';
import { CloudinaryResumeDocumentReader } from './infrastructure/storage/CloudinaryResumeDocumentReader.js';

import { UploadResume } from './application/use-cases/UploadResume.js';
import { CalculateAtsScore } from './application/use-cases/CalculateAtsScore.js';
import { CalculateJobMatch } from './application/use-cases/CalculateJobMatch.js';
import { CalculateRecruiterJobMatch } from './application/use-cases/CalculateRecruiterJobMatch.js';

import { ResumeController } from './presentation/controllers/ResumeController.js';
import { createResumeRoutes } from './presentation/routes/ResumeRoutes.js';
import { JobMatchController } from './presentation/controllers/JobMatchController.js';
import { createJobMatchRoutes } from './presentation/routes/JobMatchRoutes.js';

dotenv.config();

const app = express();

app.use(express.json());

const resumeRepository = new MongoResumeRepository();
const jobMatchRepository = new MongoJobMatchRepository();
const resumeParser = new ResumeParser();
const resumeDocumentReader = new CloudinaryResumeDocumentReader();
const resumeAnalyzer = new GeminiResumeAnalyzer();
const calculateAtsScore = new CalculateAtsScore();
const resumeStorage = new CloudinaryResumeStorage();

const uploadResume = new UploadResume(
  resumeRepository,
  resumeParser,
  resumeAnalyzer,
  calculateAtsScore,
  resumeStorage
);

const resumeController = new ResumeController(uploadResume, resumeRepository);

const jobMatcher = new GeminiJobMatcher();
const jobServiceClient = new HttpJobServiceClient();
const profileServiceClient = new HttpProfileServiceClient();

const applicationServiceClient = new HttpApplicationServiceClient();

const calculateRecruiterJobMatch = new CalculateRecruiterJobMatch(
  jobServiceClient,
  jobMatcher,
  jobMatchRepository,
  applicationServiceClient,
  profileServiceClient,
  resumeDocumentReader,
  resumeParser
);

const calculateJobMatch = new CalculateJobMatch(
  jobServiceClient,
  jobMatcher,
  jobMatchRepository,
  profileServiceClient,
  resumeDocumentReader,
  resumeParser
);

const jobMatchController = new JobMatchController(calculateJobMatch, calculateRecruiterJobMatch);

app.use('/resume', createResumeRoutes(resumeController));

app.use('/job-match', createJobMatchRoutes(jobMatchController));

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'ATS Service is running',
  });
});

const PORT = Number(process.env.PORT) || 4040;

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`ATS Service running on port ${PORT}`);
  });
};

startServer();
