import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';

export class SubmitInterview {
  constructor(private readonly sessionRepository: InterviewSessionRepository) {}

  async execute(input: { sessionId: string; workerId: string }) {
    const { sessionId, workerId } = input;

    if (!sessionId?.trim()) {
      throw new Error('Interview session ID is required');
    }

    if (!workerId?.trim()) {
      throw new Error('Worker ID is required');
    }

    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new Error('Interview session not found');
    }

    if (session.workerId !== workerId) {
      throw new Error('Access denied to this interview session');
    }

    session.submit();

    const updatedSession = await this.sessionRepository.update(session);

    return {
      sessionId: updatedSession.id,
      applicationId: updatedSession.applicationId,
      status: updatedSession.status,
      submittedAt: updatedSession.submittedAt,
      totalQuestions: updatedSession.questions.length,
      answeredQuestions: updatedSession.answers.length,
    };
  }
}
