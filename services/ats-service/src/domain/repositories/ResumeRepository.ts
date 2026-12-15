import type { Resume } from '../entities/Resume.js';

export interface ResumeRepository {
  create(resume: Resume): Promise<Resume>;
  findById(id: string, userId: string): Promise<Resume | null>;
  findByUserId(userId: string): Promise<Resume[]>;
}
