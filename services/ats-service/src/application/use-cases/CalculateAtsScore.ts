import type { ResumeAnalysis } from '../interfaces/ResumeAnalyzer.js';

export interface AtsScoreResult {
  totalScore: number;
  breakdown: {
    contactInformation: number;
    professionalSummary: number;
    skills: number;
    experience: number;
    education: number;
    projects: number;
    certifications: number;
  };
}

export class CalculateAtsScore {
  execute(analysis: ResumeAnalysis): AtsScoreResult {
    const hasValue = (value: string | null | undefined): boolean =>
      typeof value === 'string' && value.trim().length > 0;

    const countUniqueEntries = (entries: string[]): number => {
      const normalized = entries.filter(hasValue).map((entry) => entry.trim().toLowerCase());

      return new Set(normalized).size;
    };

    const breakdown = {
      contactInformation: (hasValue(analysis.email) ? 5 : 0) + (hasValue(analysis.phone) ? 5 : 0),

      professionalSummary:
        hasValue(analysis.professionalSummary) && analysis.professionalSummary.trim().length >= 50
          ? 10
          : 0,

      skills: Math.min(30, countUniqueEntries(analysis.skills) * 3),

      experience: Math.min(25, countUniqueEntries(analysis.experience) * 10),

      education: countUniqueEntries(analysis.education) > 0 ? 10 : 0,

      projects: Math.min(10, countUniqueEntries(analysis.projects) * 5),

      certifications: Math.min(5, countUniqueEntries(analysis.certifications) * 2.5),
    };

    const totalScore = Math.round(
      Object.values(breakdown).reduce((total, score) => total + score, 0)
    );

    return {
      totalScore: Math.min(100, Math.max(0, totalScore)),
      breakdown,
    };
  }
}
