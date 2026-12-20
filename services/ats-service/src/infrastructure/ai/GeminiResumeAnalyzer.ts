import { GoogleGenAI } from '@google/genai';

import type {
  ResumeAnalysis,
  ResumeAnalyzer,
} from '../../application/interfaces/ResumeAnalyzer.js';

type ExtractedSections = {
  experience: string[];
  education: string[];
  projects: string[];
  certifications: string[];
};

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
You are an expert ATS resume parser and information extraction system.

Extract ALL information explicitly present in the resume.
Never omit information because dates, employers, or institutions are missing.

Return ONLY valid JSON using this exact structure:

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

EXTRACTION RULES:

CONTACT:
- Extract actual email and phone numbers.
- Never invent contact information.
- Use null if genuinely unavailable.

SUMMARY:
- Preserve the complete professional summary.

SKILLS:
- Extract all technical and soft skills.
- Remove duplicates.

EXPERIENCE:
- Include employment, freelance, internships, project-based work,
  and practical development experience.
- Preserve titles, responsibilities and durations.
- Missing company names or dates must not result in an empty array.

EDUCATION:
- Extract all degrees, diplomas and qualifications.
- Include institution and dates when available.
- A diploma is valid education.

PROJECTS:
- Extract every project.
- Preserve project names, descriptions, technologies and responsibilities.
- Include personal and academic projects.

CERTIFICATIONS:
- Extract only explicitly mentioned certifications.

STRENGTHS:
- Extract strengths supported by the resume.

WEAKNESSES:
- Identify genuine limitations without assuming missing dates
  or company names mean a lack of experience.

MISSING INFORMATION:
- Mention only genuinely unavailable information.

ACCURACY:
- Never invent information.
- Preserve meaningful details.
- Use informative strings for array entries.
- Do not return empty arrays when corresponding information exists.

Review the complete resume before returning the JSON.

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

    const analysis = this.validateAnalysis(result);
    const extractedSections = this.extractResumeSections(resumeText);

    const completedAnalysis: ResumeAnalysis = {
      ...analysis,

      email: analysis.email ?? this.extractEmail(resumeText),
      phone: analysis.phone ?? this.extractPhone(resumeText),

      experience: this.mergeSections(analysis.experience, extractedSections.experience),

      education: this.mergeSections(analysis.education, extractedSections.education),

      projects: this.mergeSections(analysis.projects, extractedSections.projects),

      certifications: this.mergeSections(analysis.certifications, extractedSections.certifications),
    };

    return completedAnalysis;
  }

  private extractResumeSections(resumeText: string): ExtractedSections {
    const lines = resumeText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const sections: ExtractedSections = {
      experience: [],
      education: [],
      projects: [],
      certifications: [],
    };

    const headingMap: Record<string, keyof ExtractedSections> = {
      EXPERIENCE: 'experience',
      'WORK EXPERIENCE': 'experience',
      'PROFESSIONAL EXPERIENCE': 'experience',

      EDUCATION: 'education',
      QUALIFICATIONS: 'education',
      'EDUCATIONAL QUALIFICATIONS': 'education',

      PROJECT: 'projects',
      PROJECTS: 'projects',
      'SELECTED PROJECT': 'projects',
      'SELECTED PROJECTS': 'projects',
      'PERSONAL PROJECTS': 'projects',
      'ACADEMIC PROJECTS': 'projects',

      CERTIFICATION: 'certifications',
      CERTIFICATIONS: 'certifications',
      'LICENSES AND CERTIFICATIONS': 'certifications',
    };

    const knownHeadings = new Set([
      ...Object.keys(headingMap),
      'PROFESSIONAL SUMMARY',
      'SUMMARY',
      'PROFILE',
      'TECHNICAL SKILLS',
      'SKILLS',
      'PROFESSIONAL STRENGTHS',
      'STRENGTHS',
      'CAREER OBJECTIVE',
      'OBJECTIVE',
      'CONTACT INFORMATION',
      'PERSONAL DETAILS',
      'ACHIEVEMENTS',
      'LANGUAGES',
      'INTERESTS',
      'DECLARATION',
    ]);

    let currentSection: keyof ExtractedSections | null = null;

    for (const line of lines) {
      const normalized = line.replace(/[:\s]+$/, '').toUpperCase();

      if (knownHeadings.has(normalized)) {
        currentSection = headingMap[normalized] ?? null;
        continue;
      }

      if (currentSection) {
        sections[currentSection].push(line);
      }
    }

    return {
      experience: this.cleanSection(sections.experience),
      education: this.cleanSection(sections.education),
      projects: this.cleanSection(sections.projects),
      certifications: this.cleanSection(sections.certifications),
    };
  }

  private cleanSection(lines: string[]): string[] {
    const content = lines.join('\n').trim();

    return content ? [content] : [];
  }

  private mergeSections(aiResults: string[], extractedResults: string[]): string[] {
    if (aiResults.length > 0) {
      return aiResults;
    }

    return extractedResults;
  }

  private extractEmail(resumeText: string): string | null {
    const match = resumeText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);

    return match?.[0] ?? null;
  }

  private extractPhone(resumeText: string): string | null {
    const match = resumeText.match(/(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){9,12}\d/);

    return match?.[0]?.trim() ?? null;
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
