import { InterviewSession } from '../../domain/entities/InterviewSession.js';
import { determineInterviewDifficulty } from '../../domain/entities/InterviewQuestion.js';

import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';
import type { InterviewQuestionGenerator } from '../../domain/repositories/InterviewQuestionGenerator.js';

import type {
  InterviewApplication,
  HttpApplicationServiceClient,
} from '../../infrastructure/clients/HttpApplicationServiceClient.js';

import type { HttpJobServiceClient } from '../../infrastructure/clients/HttpJobServiceClient.js';

export class StartInterview {
  constructor(
    private readonly sessionRepository: InterviewSessionRepository,
    private readonly questionGenerator: InterviewQuestionGenerator,
    private readonly applicationService: HttpApplicationServiceClient,
    private readonly jobService: HttpJobServiceClient
  ) {}

  async execute(input: { applicationId: string; workerId: string }) {
    const { applicationId, workerId } = input;

    if (!applicationId?.trim()) {
      throw new Error('Application ID is required');
    }

    if (!workerId?.trim()) {
      throw new Error('Worker ID is required');
    }

    const application: InterviewApplication = await this.applicationService.verifyApplicationAccess(
      applicationId,
      workerId
    );

    if (!['PENDING', 'SHORTLISTED', 'INTERVIEW'].includes(application.applicationStatus)) {
      throw new Error('Interview is not available for this application');
    }

    const existingSession = await this.sessionRepository.findByApplicationId(applicationId);

    if (existingSession) {
      return {
        session: existingSession,
        resumed: true,
      };
    }

    const job = await this.jobService.getJobById(application.jobId);

    if (
      job.recruiterId !== application.recruiterId ||
      job.status !== 'PUBLISHED' ||
      job.isArchived
    ) {
      throw new Error('This job is not available for an interview');
    }

    const difficulty = determineInterviewDifficulty(job.experienceMin, job.experienceMax);

    const jobDescription = `
Job title: ${job.title}

Job description:
${job.description}

Required skills:
${job.skills.join(', ')}

Experience:
${job.experienceMin} to ${job.experienceMax} years

Employment type: ${job.employmentType}
Work mode: ${job.workMode}
    `.trim();

    const generatedQuestions = await this.questionGenerator.generate(
      job.title,
      jobDescription,
      difficulty
    );

    if (generatedQuestions.length !== 5) {
      throw new Error('AI must generate exactly five interview questions');
    }

    const questions = generatedQuestions.map((question, index) => ({
      questionNumber: index + 1,
      question: question.question,
      category: question.category,
      type: question.type,
      difficulty: question.difficulty,
      expectedSkills: question.expectedSkills,
    }));

    const session = InterviewSession.create({
      id: '',
      applicationId: application.applicationId,
      workerId: application.workerId,
      jobId: application.jobId,
      recruiterId: application.recruiterId,
      status: 'NOT_STARTED',
      questions,
      answers: [],
      currentQuestionNumber: 1,
    });

    try {
      const savedSession = await this.sessionRepository.save(session);

      return {
        session: savedSession,
        resumed: false,
      };
    } catch (error) {
      try {
        const existing = await this.sessionRepository.findByApplicationId(applicationId);

        if (existing) {
          return {
            session: existing,
            resumed: true,
          };
        }
      } catch {
        // Preserve the original save error if the recovery lookup fails.
      }

      throw error;
    }
  }
}
