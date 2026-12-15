import type { JobMatchAnalysis } from '../../domain/entities/JobMatchAnalysis.js';

export interface JobMatcher {
  match(
    resumeText: string,
    job: {
      title: string;
      description: string;
      skills: string[];
      experienceMin: number;
      experienceMax: number;
      employmentType: string;
      workMode: string;
    }
  ): Promise<JobMatchAnalysis>;
}
