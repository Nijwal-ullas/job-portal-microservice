import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';

export class GetWorkerInterviewStatuses {
  constructor(private readonly sessionRepository: InterviewSessionRepository) {}

  async execute(workerId: string) {
    if (!workerId?.trim()) {
      throw new Error('Worker ID is required');
    }

    const sessions = await this.sessionRepository.findByWorkerId(workerId);

    return sessions.map((session) => ({
      sessionId: session.id,
      applicationId: session.applicationId,
      status: session.status,
      submittedAt: session.submittedAt,
      evaluatedAt: session.evaluatedAt,
      totalScore: session.totalScore,
    }));
  }
}
