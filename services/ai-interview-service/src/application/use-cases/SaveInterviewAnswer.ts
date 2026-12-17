import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';

export class SaveInterviewAnswer {
  constructor(private readonly sessionRepository: InterviewSessionRepository) {}

  async execute(input: {
    sessionId: string;
    workerId: string;
    questionNumber: number;
    answer: string;
  }) {
    const { sessionId, workerId, questionNumber, answer } = input;

    if (!sessionId?.trim()) {
      throw new Error('Interview session ID is required');
    }

    if (!workerId?.trim()) {
      throw new Error('Worker ID is required');
    }

    if (!Number.isInteger(questionNumber)) {
      throw new Error('Invalid question number');
    }

    if (typeof answer !== 'string' || !answer.trim()) {
      throw new Error('Answer cannot be empty');
    }

    if (answer.length > 10000) {
      throw new Error('Answer cannot exceed 10000 characters');
    }

    const session = await this.sessionRepository.findById(sessionId);

    if (!session) {
      throw new Error('Interview session not found');
    }

    if (session.workerId !== workerId) {
      throw new Error('Access denied to this interview session');
    }

    session.saveAnswer(questionNumber, answer);

    const updatedSession = await this.sessionRepository.update(session);

    return {
      sessionId: updatedSession.id,
      status: updatedSession.status,
      currentQuestionNumber: updatedSession.currentQuestionNumber,
      totalQuestions: updatedSession.questions.length,
      savedAnswer: updatedSession.answers.find((item) => item.questionNumber === questionNumber),
    };
  }
}
