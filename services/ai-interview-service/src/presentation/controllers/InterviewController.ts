import type { Request, Response } from 'express';

import { GenerateInterviewQuestions } from '../../application/use-cases/GenerateInterviewQuestions.js';
import { StartInterview } from '../../application/use-cases/StartInterview.js';
import { SaveInterviewAnswer } from '../../application/use-cases/SaveInterviewAnswer.js';
import { SubmitInterview } from '../../application/use-cases/SubmitInterview.js';
import { GetWorkerInterviewStatuses } from '../../application/use-cases/GetWorkerInterviewStatuses.js';
import { EvaluateSubmittedInterview } from '../../application/use-cases/EvaluateSubmittedInterview.js';
import { GetRecruiterInterviewReport } from '../../application/use-cases/GetRecruiterInterviewReport.js';

export class InterviewController {
  constructor(
    private readonly generateInterviewQuestions: GenerateInterviewQuestions,
    private readonly startInterview: StartInterview,
    private readonly saveInterviewAnswer: SaveInterviewAnswer,
    private readonly submitInterview: SubmitInterview,
    private readonly getWorkerInterviewStatuses: GetWorkerInterviewStatuses,
    private readonly evaluateSubmittedInterview: EvaluateSubmittedInterview,
    private readonly getRecruiterInterviewReport: GetRecruiterInterviewReport
  ) {}

  generateQuestions = async (req: Request, res: Response): Promise<void> => {
    try {
      const { jobTitle, jobDescription, experienceMin, experienceMax } = req.body as {
        jobTitle?: string;
        jobDescription?: string;
        experienceMin?: number;
        experienceMax?: number;
      };

      const questions = await this.generateInterviewQuestions.execute({
        jobTitle: jobTitle ?? '',
        jobDescription: jobDescription ?? '',
        experienceMin: experienceMin ?? NaN,
        experienceMax: experienceMax ?? NaN,
      });

      res.status(200).json({
        success: true,
        message: 'Five interview questions generated successfully',
        data: {
          totalQuestions: questions.length,
          questions,
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to generate interview questions';

      const statusCode =
        message.includes('required') ||
        message.includes('characters') ||
        message.includes('too long') ||
        message.includes('Invalid job experience')
          ? 400
          : 500;

      console.error('Question generation error:', error);

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };

  start = async (req: Request, res: Response): Promise<void> => {
    try {
      const { applicationId } = req.body as {
        applicationId?: string;
      };

      const workerId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (typeof workerId !== 'string' || !workerId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated worker identity is required',
        });
        return;
      }

      if (userRole !== 'WORKER') {
        res.status(403).json({
          success: false,
          message: 'Only workers can start interviews',
        });
        return;
      }

      const result = await this.startInterview.execute({
        applicationId: applicationId ?? '',
        workerId,
      });

      const session = result.session;

      res.status(200).json({
        success: true,
        message: result.resumed
          ? 'Existing interview session retrieved'
          : 'Interview started successfully',
        data: {
          sessionId: session.id,
          applicationId: session.applicationId,
          status: session.status,
          currentQuestionNumber: session.currentQuestionNumber,
          totalQuestions: session.questions.length,
          questions: session.questions.map((question) => ({
            questionNumber: question.questionNumber,
            question: question.question,
            category: question.category,
            type: question.type,
          })),
          answers: session.answers.map((answer) => ({
            questionNumber: answer.questionNumber,
            answer: answer.answer,
            submittedAt: answer.submittedAt,
          })),
          resumed: result.resumed,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to start interview';

      console.error('Start interview error:', error);

      const statusCode =
        message.includes('required') || message.includes('not available')
          ? 400
          : message.includes('not found') || message.includes('access denied')
            ? 404
            : 500;

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };

  saveAnswer = async (req: Request, res: Response): Promise<void> => {
    try {
      const { questionNumber, answer } = req.body as {
        questionNumber?: number;
        answer?: string;
      };

      const rawSessionId = req.params.sessionId;
      const sessionId = Array.isArray(rawSessionId) ? rawSessionId[0] : rawSessionId;

      const workerId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (typeof sessionId !== 'string' || !sessionId.trim()) {
        res.status(400).json({
          success: false,
          message: 'Interview session ID is required',
        });
        return;
      }

      if (typeof workerId !== 'string' || !workerId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated worker identity is required',
        });
        return;
      }

      if (userRole !== 'WORKER') {
        res.status(403).json({
          success: false,
          message: 'Only workers can save interview answers',
        });
        return;
      }

      const result = await this.saveInterviewAnswer.execute({
        sessionId,
        workerId,
        questionNumber: questionNumber ?? NaN,
        answer: answer ?? '',
      });

      res.status(200).json({
        success: true,
        message: 'Interview answer saved successfully',
        data: result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save interview answer';

      console.error('Save interview answer error:', error);

      const statusCode =
        message.includes('required') ||
        message.includes('Invalid question') ||
        message.includes('cannot be empty') ||
        message.includes('cannot exceed')
          ? 400
          : message.includes('not found')
            ? 404
            : message.includes('Access denied')
              ? 403
              : message.includes('cannot be changed')
                ? 409
                : 500;

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };

  submit = async (req: Request, res: Response): Promise<void> => {
    try {
      const rawSessionId = req.params.sessionId;
      const sessionId = Array.isArray(rawSessionId) ? rawSessionId[0] : rawSessionId;

      const workerId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (typeof sessionId !== 'string' || !sessionId.trim()) {
        res.status(400).json({
          success: false,
          message: 'Interview session ID is required',
        });
        return;
      }

      if (typeof workerId !== 'string' || !workerId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated worker identity is required',
        });
        return;
      }

      if (userRole !== 'WORKER') {
        res.status(403).json({
          success: false,
          message: 'Only workers can submit interviews',
        });
        return;
      }

      const result = await this.submitInterview.execute({
        sessionId,
        workerId,
      });

      let evaluationResult = null;
      let evaluationPending = false;

      try {
        evaluationResult = await this.evaluateSubmittedInterview.execute({
          sessionId,
        });
      } catch (evaluationError) {
        evaluationPending = true;

        console.error('Interview submitted, but AI evaluation failed:', evaluationError);
      }

      res.status(200).json({
        success: true,
        message: evaluationPending
          ? 'Interview submitted successfully. Evaluation is pending.'
          : 'Interview submitted and evaluated successfully',
        data: {
          ...result,
          ...(evaluationResult
            ? {
                status: evaluationResult.status,
                totalScore: evaluationResult.totalScore,
                evaluatedAt: evaluationResult.evaluatedAt,
              }
            : {}),
          evaluationPending,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit interview';

      console.error('Submit interview error:', error);

      const statusCode =
        message.includes('required') || message.includes('unanswered')
          ? 400
          : message.includes('not found')
            ? 404
            : message.includes('Access denied')
              ? 403
              : message.includes('already been submitted')
                ? 409
                : 500;

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };

  getMyStatuses = async (req: Request, res: Response): Promise<void> => {
    try {
      const workerId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (typeof workerId !== 'string' || !workerId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated worker identity is required',
        });
        return;
      }

      if (userRole !== 'WORKER') {
        res.status(403).json({
          success: false,
          message: 'Only workers can view their interview statuses',
        });
        return;
      }

      const statuses = await this.getWorkerInterviewStatuses.execute(workerId);

      res.status(200).json({
        success: true,
        message: 'Interview statuses retrieved successfully',
        data: statuses,
      });
    } catch (error) {
      console.error('Get interview statuses error:', error);

      res.status(500).json({
        success: false,
        message: 'Failed to retrieve interview statuses',
      });
    }
  };

  getRecruiterReport = async (req: Request, res: Response): Promise<void> => {
    try {
      const rawApplicationId = req.params.applicationId;
      const applicationId = Array.isArray(rawApplicationId)
        ? rawApplicationId[0]
        : rawApplicationId;

      const recruiterId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (userRole !== 'RECRUITER') {
        res.status(403).json({
          success: false,
          message: 'Only recruiters can view interview reports',
        });
        return;
      }

      if (typeof recruiterId !== 'string' || !recruiterId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated recruiter identity is required',
        });
        return;
      }

      const report = await this.getRecruiterInterviewReport.execute({
        applicationId: typeof applicationId === 'string' ? applicationId : '',
        recruiterId,
      });

      res.status(200).json({
        success: true,
        message: 'Interview report retrieved successfully',
        data: report,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to retrieve interview report';

      const statusCode = message.includes('Access denied')
        ? 403
        : message.includes('required')
          ? 400
          : 500;

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };

  evaluateRecruiterInterview = async (req: Request, res: Response): Promise<void> => {
    try {
      const rawApplicationId = req.params.applicationId;
      const applicationId = Array.isArray(rawApplicationId)
        ? rawApplicationId[0]
        : rawApplicationId;

      const recruiterId = req.headers['x-authenticated-user-id'];
      const userRole = req.headers['x-authenticated-user-role'];

      if (userRole !== 'RECRUITER') {
        res.status(403).json({
          success: false,
          message: 'Only recruiters can request interview evaluation',
        });
        return;
      }

      if (typeof recruiterId !== 'string' || !recruiterId.trim()) {
        res.status(401).json({
          success: false,
          message: 'Authenticated recruiter identity is required',
        });
        return;
      }

      const report = await this.getRecruiterInterviewReport.execute({
        applicationId: typeof applicationId === 'string' ? applicationId : '',
        recruiterId,
      });

      if (!('sessionId' in report) || !report.sessionId) {
        res.status(404).json({
          success: false,
          message: 'No interview session exists for this application',
        });
        return;
      }

      const evaluation = await this.evaluateSubmittedInterview.execute({
        sessionId: report.sessionId,
      });

      res.status(200).json({
        success: true,
        message: 'Interview evaluation completed successfully',
        data: evaluation,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to evaluate interview';

      const statusCode = message.includes('Access denied')
        ? 403
        : message.includes('not found')
          ? 404
          : message.includes('Only submitted')
            ? 409
            : 500;

      res.status(statusCode).json({
        success: false,
        message,
      });
    }
  };
}
