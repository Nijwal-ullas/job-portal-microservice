import { GoogleGenAI } from '@google/genai';

import type {
  ResumeAnalysis,
  ResumeAnalyzer,
} from '../../application/interfaces/ResumeAnalyzer.js';

export class GeminiResumeAnalyzer implements ResumeAnalyzer {
  private readonly ai: GoogleGenAI;
  private readonly model: string;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is missing from environment variables');
    }

    this.ai = new GoogleGenAI({ apiKey });
    this.model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  }

  async analyze(resumeText: string): Promise<ResumeAnalysis> {
    const prompt = `
You are an expert Applicant Tracking System (ATS) resume analyzer.

Analyze the following resume and return ONLY valid JSON.

Extract information accurately. Do not invent information.
If information is unavailable, use null for candidateName, email and phone,
and an empty string or empty array for other fields.

Return this exact JSON structure:

{
  "candidateName": null,
  "email": null,
  "phone": null,
  "professionalSummary": "",
  "skills": [],
  "education": [],
  "experience": [],
  "projects": [],
  "certifications": [],
  "strengths": [],
  "weaknesses": [],
  "missingInformation": [],
  "improvementSuggestions": []
}

Rules:
- Identify technical and soft skills separately where possible.
- Summarize work experience without inventing dates or responsibilities.
- Identify actual projects mentioned in the resume.
- Highlight missing or unclear information.
- Give practical suggestions to improve the resume.
- Do not generate an ATS score. Our backend calculates that separately.

RESUME:
${resumeText}
`;

    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text;

    if (!responseText) {
      throw new Error('Gemini returned an empty response');
    }

    let result: unknown;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error('Gemini returned invalid JSON');
    }

    return this.validateAnalysis(result);
  }

  private validateAnalysis(value: unknown): ResumeAnalysis {
    if (!value || typeof value !== 'object') {
      throw new Error('Invalid resume analysis response');
    }

    const data = value as Record<string, unknown>;

    const stringField = (field: string): string => {
      return typeof data[field] === 'string' ? data[field] : '';
    };

    const nullableStringField = (field: string): string | null => {
      return typeof data[field] === 'string' ? (data[field] as string) : null;
    };

    const arrayField = (field: string): string[] => {
      const result = data[field];

      if (!Array.isArray(result)) {
        return [];
      }

      return result.filter((item): item is string => typeof item === 'string');
    };

    return {
      candidateName: nullableStringField('candidateName'),
      email: nullableStringField('email'),
      phone: nullableStringField('phone'),
      professionalSummary: stringField('professionalSummary'),
      skills: arrayField('skills'),
      education: arrayField('education'),
      experience: arrayField('experience'),
      projects: arrayField('projects'),
      certifications: arrayField('certifications'),
      strengths: arrayField('strengths'),
      weaknesses: arrayField('weaknesses'),
      missingInformation: arrayField('missingInformation'),
      improvementSuggestions: arrayField('improvementSuggestions'),
    };
  }
}
