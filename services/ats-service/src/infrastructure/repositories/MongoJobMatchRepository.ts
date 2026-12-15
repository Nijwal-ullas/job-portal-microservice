import type { JobMatch } from '../../domain/entities/JobMatch.js';
import { JobMatch as JobMatchEntity } from '../../domain/entities/JobMatch.js';
import type { JobMatchRepository } from '../../domain/repositories/JobMatchRepository.js';
import { JobMatchModel } from '../database/JobMatchModel.js';

export class MongoJobMatchRepository implements JobMatchRepository {
  async find(
    workerId: string,
    jobId: string,
    resumeId: string,
    jobFingerprint: string
  ): Promise<JobMatch | null> {
    const document = await JobMatchModel.findOne({
      workerId,
      jobId,
      resumeId,
      jobFingerprint,
    }).lean();

    if (!document) return null;

    return new JobMatchEntity({
      id: String(document._id),
      workerId: document.workerId,
      jobId: document.jobId,
      resumeId: document.resumeId,
      analysis: document.analysis,
      jobFingerprint: document.jobFingerprint,
      createdAt: document.createdAt,
    });
  }

  async findByWorkerAndResume(workerId: string, resumeId: string): Promise<JobMatch[]> {
    const documents = await JobMatchModel.find({
      workerId,
      resumeId,
    })
      .sort({ createdAt: -1 })
      .lean();

    return documents.map(
      (document) =>
        new JobMatchEntity({
          id: String(document._id),
          workerId: document.workerId,
          jobId: document.jobId,
          resumeId: document.resumeId,
          analysis: document.analysis,
          jobFingerprint: document.jobFingerprint,
          createdAt: document.createdAt,
        })
    );
  }

  async save(jobMatch: JobMatch): Promise<JobMatch> {
    const data = jobMatch.toObject();

    const document = await JobMatchModel.findOneAndUpdate(
      {
        workerId: data.workerId,
        jobId: data.jobId,
        resumeId: data.resumeId,
      },
      {
        $set: {
          analysis: data.analysis,
          jobFingerprint: data.jobFingerprint,
        },
        $setOnInsert: {
          workerId: data.workerId,
          jobId: data.jobId,
          resumeId: data.resumeId,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    return new JobMatchEntity({
      id: String(document._id),
      workerId: document.workerId,
      jobId: document.jobId,
      resumeId: document.resumeId,
      analysis: document.analysis,
      jobFingerprint: document.jobFingerprint,
      createdAt: document.createdAt,
    });
  }
}
