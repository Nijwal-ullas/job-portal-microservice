import 'dotenv/config';

import express from 'express';

import { connectDatabase } from './infrastructure/database/connection.js';

import { GenerateInterviewQuestions } from './application/use-cases/GenerateInterviewQuestions.js';
import { StartInterview } from './application/use-cases/StartInterview.js';
import { SaveInterviewAnswer } from './application/use-cases/SaveInterviewAnswer.js';
import { SubmitInterview } from './application/use-cases/SubmitInterview.js';
import { GetWorkerInterviewStatuses } from './application/use-cases/GetWorkerInterviewStatuses.js';
import { EvaluateSubmittedInterview } from './application/use-cases/EvaluateSubmittedInterview.js';
import { GetRecruiterInterviewReport } from './application/use-cases/GetRecruiterInterviewReport.js';

import { LangChainInterviewQuestionGenerator } from './infrastructure/ai/chains/generateInterviewQuestions.js';
import { LangChainInterviewEvaluator } from './infrastructure/ai/chains/evaluateInterviewAnswers.js';
import { HttpApplicationServiceClient } from './infrastructure/clients/HttpApplicationServiceClient.js';
import { HttpJobServiceClient } from './infrastructure/clients/HttpJobServiceClient.js';
import { MongoInterviewSessionRepository } from './infrastructure/repositories/MongoInterviewSessionRepository.js';

import { InterviewController } from './presentation/controllers/InterviewController.js';
import createInterviewRoutes from './presentation/routes/InterviewRoutes.js';
import { verifyGateway } from './presentation/middlewares/verifyGateway.js';

const app = express();

const PORT = Number(process.env.PORT) || 4045;

app.use(express.json());

const questionGenerator = new LangChainInterviewQuestionGenerator();
const interviewEvaluator = new LangChainInterviewEvaluator();

const sessionRepository = new MongoInterviewSessionRepository();
const applicationService = new HttpApplicationServiceClient();
const jobService = new HttpJobServiceClient();

const generateInterviewQuestions = new GenerateInterviewQuestions(questionGenerator);

const startInterview = new StartInterview(
  sessionRepository,
  questionGenerator,
  applicationService,
  jobService
);

const saveInterviewAnswer = new SaveInterviewAnswer(sessionRepository);

const submitInterview = new SubmitInterview(sessionRepository);

const getWorkerInterviewStatuses = new GetWorkerInterviewStatuses(sessionRepository);

const evaluateSubmittedInterview = new EvaluateSubmittedInterview(
  sessionRepository,
  interviewEvaluator
);

const getRecruiterInterviewReport = new GetRecruiterInterviewReport(sessionRepository);

const interviewController = new InterviewController(
  generateInterviewQuestions,
  startInterview,
  saveInterviewAnswer,
  submitInterview,
  getWorkerInterviewStatuses,
  evaluateSubmittedInterview,
  getRecruiterInterviewReport
);

app.use('/api/interviews', verifyGateway, createInterviewRoutes(interviewController));

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI Interview Service is running',
  });
});

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`AI Interview Service running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start AI Interview Service:', error);
    process.exit(1);
  }
};

void startServer();
