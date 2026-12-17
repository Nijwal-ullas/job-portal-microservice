import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';

export class GetRecruiterInterviewReport {
  constructor(private readonly sessionRepository: InterviewSessionRepository) {}

  async execute(input: { applicationId: string; recruiterId: string }) {
    const { applicationId, recruiterId } = input;

    if (!applicationId?.trim()) {
      throw new Error('Application ID is required');
    }

    if (!recruiterId?.trim()) {
      throw new Error('Recruiter ID is required');
    }

    const session = await this.sessionRepository.findByApplicationId(applicationId);

    if (!session) {
      return {
        applicationId,
        status: 'NOT_STARTED' as const,
        totalScore: null,
        evaluatedAt: null,
        evaluation: null,
      };
    }

    if (session.recruiterId !== recruiterId) {
      throw new Error('Access denied to this interview report');
    }

    return {
      sessionId: session.id,
      applicationId: session.applicationId,
      status: session.status,
      totalScore: session.totalScore ?? null,
      submittedAt: session.submittedAt ?? null,
      evaluatedAt: session.evaluatedAt ?? null,
      evaluation: session.evaluation ?? null,
    };
  }
}
