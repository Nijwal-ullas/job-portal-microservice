import type { InterviewSession } from '../entities/InterviewSession.js';

export interface InterviewSessionRepository {
  save(session: InterviewSession): Promise<InterviewSession>;

  findById(id: string): Promise<InterviewSession | null>;

  findByApplicationId(applicationId: string): Promise<InterviewSession | null>;

  findByWorkerId(workerId: string): Promise<InterviewSession[]>;

  findByRecruiterId(recruiterId: string): Promise<InterviewSession[]>;

  update(session: InterviewSession): Promise<InterviewSession>;
}
