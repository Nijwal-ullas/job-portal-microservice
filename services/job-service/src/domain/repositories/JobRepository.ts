import { Job } from '../entities/Job.js';

export interface JobRepository {
  save(job: Job): Promise<Job>;

  findById(id: string): Promise<Job | null>;

  findAll(): Promise<Job[]>;

  findByRecruiterId(recruiterId: string): Promise<Job[]>;

  update(job: Job): Promise<Job>;

  delete(id: string): Promise<void>;

  findAllForAdmin(): Promise<Job[]>;
}
