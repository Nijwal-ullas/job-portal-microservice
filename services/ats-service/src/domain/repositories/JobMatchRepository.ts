import type { JobMatch } from '../entities/JobMatch.js';

export interface JobMatchRepository {
  find(
    workerId: string,
    jobId: string,
    resumeId: string,
    jobFingerprint: string
  ): Promise<JobMatch | null>;

  findByWorkerAndResume(workerId: string, resumeId: string): Promise<JobMatch[]>;

  save(jobMatch: JobMatch): Promise<JobMatch>;
}
