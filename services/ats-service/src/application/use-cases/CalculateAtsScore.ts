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
    const breakdown = {
      contactInformation: (analysis.email ? 5 : 0) + (analysis.phone ? 5 : 0),

      professionalSummary: analysis.professionalSummary.trim().length >= 50 ? 10 : 0,

      skills: Math.min(30, analysis.skills.length * 3),

      experience: Math.min(25, analysis.experience.length * 10),

      education: analysis.education.length > 0 ? 10 : 0,

      projects: Math.min(10, analysis.projects.length * 5),

      certifications: Math.min(5, analysis.certifications.length * 2.5),
    };

    const totalScore = Math.round(
      Object.values(breakdown).reduce((total, score) => total + score, 0)
    );

    return {
      totalScore: Math.min(100, totalScore),
      breakdown,
    };
  }
}
