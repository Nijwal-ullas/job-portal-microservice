import type { InterviewSessionRepository } from '../../domain/repositories/InterviewSessionRepository.js';

import {
  InterviewSession,
  type InterviewSessionProps,
} from '../../domain/entities/InterviewSession.js';

import { InterviewSessionModel } from '../database/InterviewSessionModel.js';
import type { InterviewSessionDocument } from '../database/InterviewSessionModel.js';

export class MongoInterviewSessionRepository implements InterviewSessionRepository {
  private toDomain(document: InterviewSessionDocument): InterviewSession {
    const props: InterviewSessionProps = {
      id: document._id.toString(),
      applicationId: document.applicationId,
      workerId: document.workerId,
      jobId: document.jobId,
      recruiterId: document.recruiterId,
      status: document.status,
      questions: document.questions,
      answers: document.answers,
      currentQuestionNumber: document.currentQuestionNumber,
      startedAt: document.startedAt,
      submittedAt: document.submittedAt,
      evaluatedAt: document.evaluatedAt,
      totalScore: document.totalScore,
      evaluation: document.evaluation,
      recordingConsent: document.recordingConsent,
      recordings: document.recordings ?? [],
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };

    return InterviewSession.create(props);
  }

  async save(session: InterviewSession): Promise<InterviewSession> {
    const document = await InterviewSessionModel.create({
      applicationId: session.applicationId,
      workerId: session.workerId,
      jobId: session.jobId,
      recruiterId: session.recruiterId,
      status: session.status,
      questions: session.questions,
      answers: session.answers,
      currentQuestionNumber: session.currentQuestionNumber,
      startedAt: session.startedAt,
      submittedAt: session.submittedAt,
      evaluatedAt: session.evaluatedAt,
      totalScore: session.totalScore,
      evaluation: session.evaluation,
      recordingConsent: session.recordingConsent,
      recordings: session.recordings,
    });

    return this.toDomain(document);
  }

  async findById(id: string): Promise<InterviewSession | null> {
    const document = await InterviewSessionModel.findById(id);

    return document ? this.toDomain(document) : null;
  }

  async findByApplicationId(applicationId: string): Promise<InterviewSession | null> {
    const document = await InterviewSessionModel.findOne({ applicationId });

    return document ? this.toDomain(document) : null;
  }

  async findByWorkerId(workerId: string): Promise<InterviewSession[]> {
    const documents = await InterviewSessionModel.find({ workerId }).sort({
      createdAt: -1,
    });

    return documents.map((document) => this.toDomain(document));
  }

  async findByRecruiterId(recruiterId: string): Promise<InterviewSession[]> {
    const documents = await InterviewSessionModel.find({ recruiterId }).sort({
      createdAt: -1,
    });

    return documents.map((document) => this.toDomain(document));
  }

  async update(session: InterviewSession): Promise<InterviewSession> {
    const document = await InterviewSessionModel.findByIdAndUpdate(
      session.id,
      {
        status: session.status,
        questions: session.questions,
        answers: session.answers,
        currentQuestionNumber: session.currentQuestionNumber,
        startedAt: session.startedAt,
        submittedAt: session.submittedAt,
        evaluatedAt: session.evaluatedAt,
        totalScore: session.totalScore,
        evaluation: session.evaluation,
        recordingConsent: session.recordingConsent,
        recordings: session.recordings,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!document) {
      throw new Error('Interview session not found');
    }

    return this.toDomain(document);
  }
}
