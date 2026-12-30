import type { Application } from '../entities/Application.js';

export interface ApplicationRepository {
  save(application: Application): Promise<Application>;

  findById(id: string): Promise<Application | null>;

  findByWorkerId(workerId: string): Promise<Application[]>;

  findByJobId(jobId: string): Promise<Application[]>;

  findByRecruiterId(recruiterId: string): Promise<Application[]>;

  findByWorkerAndJob(workerId: string, jobId: string): Promise<Application | null>;

  existsByRecruiterAndWorker(recruiterId: string, workerId: string): Promise<boolean>;

  update(application: Application): Promise<Application>;

  delete(id: string): Promise<void>;

  findAll(): Promise<Application[]>;
}
