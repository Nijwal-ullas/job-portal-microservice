export interface ResumeAnalysis {
  candidateName: string | null;
  email: string | null;
  phone: string | null;
  professionalSummary: string;
  skills: string[];
  education: string[];
  experience: string[];
  projects: string[];
  certifications: string[];
  strengths: string[];
  weaknesses: string[];
  missingInformation: string[];
  improvementSuggestions: string[];
}

export interface AtsScore {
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
