import type { ApplicationRepository } from '../../domain/repositories/ApplicationRepository.js';
import { Application } from '../../domain/entities/Application.js';
import { ApplicationModel } from '../database/ApplicationModel.js';
import type { ApplicationDocument } from '../database/ApplicationModel.js';

export class MongoApplicationRepository implements ApplicationRepository {
  private toDomain(document: ApplicationDocument): Application {
    return Application.create({
      id: document._id.toString(),
      jobId: document.jobId,
      workerId: document.workerId,
      recruiterId: document.recruiterId,
      resumeUrl: document.resumeUrl,
      atsResumeId: document.atsResumeId,
      coverLetter: document.coverLetter,
      status: document.status,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }

  async save(application: Application): Promise<Application> {
    const document = await ApplicationModel.create({
      jobId: application.jobId,
      workerId: application.workerId,
      recruiterId: application.recruiterId,
      resumeUrl: application.resumeUrl,
      atsResumeId: application.atsResumeId,
      coverLetter: application.coverLetter,
      status: application.status,
    });

    return this.toDomain(document);
  }

  async findById(id: string): Promise<Application | null> {
    const document = await ApplicationModel.findById(id);

    if (!document) {
      return null;
    }

    return this.toDomain(document);
  }

  async findByWorkerId(workerId: string): Promise<Application[]> {
    const documents = await ApplicationModel.find({ workerId });
    return documents.map((document) => this.toDomain(document));
  }

  async findByJobId(jobId: string): Promise<Application[]> {
    const documents = await ApplicationModel.find({ jobId });
    return documents.map((document) => this.toDomain(document));
  }

  async findByRecruiterId(recruiterId: string): Promise<Application[]> {
    const documents = await ApplicationModel.find({ recruiterId });
    return documents.map((document) => this.toDomain(document));
  }

  async findByWorkerAndJob(workerId: string, jobId: string): Promise<Application | null> {
    const document = await ApplicationModel.findOne({
      workerId,
      jobId,
      status: { $ne: 'WITHDRAWN' },
    });

    if (!document) {
      return null;
    }

    return this.toDomain(document);
  }

  async update(application: Application): Promise<Application> {
    const document = await ApplicationModel.findByIdAndUpdate(
      application.id,
      {
        jobId: application.jobId,
        workerId: application.workerId,
        recruiterId: application.recruiterId,
        resumeUrl: application.resumeUrl,
        atsResumeId: application.atsResumeId,
        coverLetter: application.coverLetter,
        status: application.status,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!document) {
      throw new Error('Application not found');
    }

    return this.toDomain(document);
  }

  async delete(id: string): Promise<void> {
    const document = await ApplicationModel.findByIdAndDelete(id);

    if (!document) {
      throw new Error('Application not found');
    }
  }

  async findAll(): Promise<Application[]> {
    const documents = await ApplicationModel.find().sort({
      createdAt: -1,
    });

    return documents.map((document) => this.toDomain(document));
  }

  async existsByRecruiterAndWorker(recruiterId: string, workerId: string): Promise<boolean> {
    const application = await ApplicationModel.exists({
      recruiterId,
      workerId,
    });

    return application !== null;
  }
}
