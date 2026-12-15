import type { ResumeAnalysis } from '../../domain/entities/ResumeAnalysis.js';

export type { ResumeAnalysis };

export interface ResumeAnalyzer {
  analyze(resumeText: string): Promise<ResumeAnalysis>;
}
