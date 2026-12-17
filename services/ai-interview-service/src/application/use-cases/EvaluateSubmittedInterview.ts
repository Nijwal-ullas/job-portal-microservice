import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';
import type { InterviewEvaluator } from '../../domain/repositories/InterviewEvaluator.js';

export class EvaluateSubmittedInterview {
  constructor(
    private readonly sessionRepository: InterviewSessionRepository,
    private readonly interviewEvaluator: InterviewEvaluator
  ) {}

  async execute(input: { sessionId: string }) {
    const { sessionId } = input;

    if (!sessionId?.trim()) {
      throw new Error('Interview session ID is required');
    }

    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new Error('Interview session not found');
    }

    if (session.status === 'EVALUATED') {
      return {
        sessionId: session.id,
        applicationId: session.applicationId,
        status: session.status,
        totalScore: session.totalScore,
        evaluatedAt: session.evaluatedAt,
        evaluation: session.evaluation,
        alreadyEvaluated: true,
      };
    }

    if (session.status !== 'SUBMITTED') {
      throw new Error('Only submitted interviews can be evaluated');
    }

    const evaluation = await this.interviewEvaluator.evaluate({
      questions: session.questions,
      answers: session.answers,
    });

    session.evaluate(evaluation);

    const updatedSession = await this.sessionRepository.update(session);

    return {
      sessionId: updatedSession.id,
      applicationId: updatedSession.applicationId,
      status: updatedSession.status,
      totalScore: updatedSession.totalScore,
      evaluatedAt: updatedSession.evaluatedAt,
      evaluation: updatedSession.evaluation,
      alreadyEvaluated: false,
    };
  }
}
