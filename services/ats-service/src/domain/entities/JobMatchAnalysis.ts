export interface JobMatchAnalysis {
  matchPercentage: number;

  matchingSkills: string[];

  missingSkills: string[];

  additionalSkills: string[];

  experienceMatch: {
    candidateExperience: string;
    requiredExperience: string;
    isMatch: boolean;
    explanation: string;
  };

  strengths: string[];

  weaknesses: string[];

  recommendations: string[];

  summary: string;
}
