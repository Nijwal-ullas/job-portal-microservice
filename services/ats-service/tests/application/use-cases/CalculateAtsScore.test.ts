import { describe, it, expect } from 'vitest';
import { CalculateAtsScore } from '../../../src/application/use-cases/CalculateAtsScore.js';
import type { ResumeAnalysis } from '../../../src/application/interfaces/ResumeAnalyzer.js';

describe('CalculateAtsScore', () => {
  const calculateAtsScore = new CalculateAtsScore();

  const createAnalysis = (overrides: Partial<ResumeAnalysis> = {}): ResumeAnalysis => ({
    candidateName: null,
    email: null,
    phone: null,
    professionalSummary: '',
    skills: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
    strengths: [],
    weaknesses: [],
    missingInformation: [],
    improvementSuggestions: [],
    ...overrides,
  });

  it('should return zero when all resume sections are empty', () => {
    const result = calculateAtsScore.execute(createAnalysis());

    expect(result.totalScore).toBe(0);
    expect(result.breakdown).toEqual({
      contactInformation: 0,
      professionalSummary: 0,
      skills: 0,
      experience: 0,
      education: 0,
      projects: 0,
      certifications: 0,
    });
  });

  it('should give 5 points when email is present', () => {
    const result = calculateAtsScore.execute(createAnalysis({ email: 'candidate@example.com' }));

    expect(result.breakdown.contactInformation).toBe(5);
  });

  it('should give 5 points when phone is present', () => {
    const result = calculateAtsScore.execute(createAnalysis({ phone: '9876543210' }));

    expect(result.breakdown.contactInformation).toBe(5);
  });

  it('should give 10 points when email and phone are present', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        email: 'candidate@example.com',
        phone: '9876543210',
      })
    );

    expect(result.breakdown.contactInformation).toBe(10);
  });

  it('should give zero when summary has fewer than 50 characters', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ professionalSummary: 'Experienced developer' })
    );

    expect(result.breakdown.professionalSummary).toBe(0);
  });

  it('should give 10 points when summary has exactly 50 characters', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ professionalSummary: 'A'.repeat(50) })
    );

    expect(result.breakdown.professionalSummary).toBe(10);
  });

  it('should trim whitespace before checking summary length', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ professionalSummary: `  ${'A'.repeat(49)}  ` })
    );

    expect(result.breakdown.professionalSummary).toBe(0);
  });

  it('should calculate 3 points per skill', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ skills: ['React', 'Node.js', 'MongoDB'] })
    );

    expect(result.breakdown.skills).toBe(9);
  });

  it('should not give more than 30 points for skills', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        skills: Array.from({ length: 15 }, (_, i) => `Skill ${i + 1}`),
      })
    );

    expect(result.breakdown.skills).toBe(30);
  });

  it('should calculate 10 points per experience entry', () => {
    const result = calculateAtsScore.execute(createAnalysis({ experience: ['Job 1', 'Job 2'] }));

    expect(result.breakdown.experience).toBe(20);
  });

  it('should not give more than 25 points for experience', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        experience: ['Job 1', 'Job 2', 'Job 3', 'Job 4'],
      })
    );

    expect(result.breakdown.experience).toBe(25);
  });

  it('should give 10 points when education is present', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ education: ['Bachelor of Computer Applications'] })
    );

    expect(result.breakdown.education).toBe(10);
  });

  it('should give zero points when education is empty', () => {
    const result = calculateAtsScore.execute(createAnalysis({ education: [] }));

    expect(result.breakdown.education).toBe(0);
  });

  it('should calculate 5 points per project', () => {
    const result = calculateAtsScore.execute(createAnalysis({ projects: ['Project 1'] }));

    expect(result.breakdown.projects).toBe(5);
  });

  it('should not give more than 10 points for projects', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        projects: ['Project 1', 'Project 2', 'Project 3'],
      })
    );

    expect(result.breakdown.projects).toBe(10);
  });

  it('should calculate 2.5 points per certification', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        certifications: ['Certification 1', 'Certification 2'],
      })
    );

    expect(result.breakdown.certifications).toBe(5);
  });

  it('should not give more than 5 points for certifications', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        certifications: ['Certification 1', 'Certification 2', 'Certification 3'],
      })
    );

    expect(result.breakdown.certifications).toBe(5);
  });

  it('should round the total score to the nearest integer', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        certifications: ['Certification 1'],
      })
    );

    expect(result.breakdown.certifications).toBe(2.5);
    expect(result.totalScore).toBe(3);
  });

  it('should never return a total score above 100', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        email: 'candidate@example.com',
        phone: '9876543210',
        professionalSummary: 'A'.repeat(100),
        skills: Array.from({ length: 15 }, (_, i) => `Skill ${i}`),
        experience: ['Job 1', 'Job 2', 'Job 3'],
        education: ['Degree'],
        projects: ['Project 1', 'Project 2'],
        certifications: ['Certificate 1', 'Certificate 2'],
      })
    );

    expect(result.totalScore).toBe(100);
  });

  it('should count an empty email string as missing', () => {
    const result = calculateAtsScore.execute(createAnalysis({ email: '' }));

    expect(result.breakdown.contactInformation).toBe(0);
  });

  it('should count an empty phone string as missing', () => {
    const result = calculateAtsScore.execute(createAnalysis({ phone: '' }));

    expect(result.breakdown.contactInformation).toBe(0);
  });

  it('should reject whitespace-only email', () => {
    const result = calculateAtsScore.execute(createAnalysis({ email: '   ' }));

    expect(result.breakdown.contactInformation).toBe(0);
  });

  it('should reject whitespace-only phone', () => {
    const result = calculateAtsScore.execute(createAnalysis({ phone: '   ' }));

    expect(result.breakdown.contactInformation).toBe(0);
  });

  it('should return zero for a whitespace-only summary', () => {
    const result = calculateAtsScore.execute(createAnalysis({ professionalSummary: '     ' }));

    expect(result.breakdown.professionalSummary).toBe(0);
  });

  it('should return zero for a 49-character summary with surrounding spaces', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ professionalSummary: ` ${'A'.repeat(49)} ` })
    );

    expect(result.breakdown.professionalSummary).toBe(0);
  });

  it('should give 10 points for a summary longer than 50 characters', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ professionalSummary: 'A'.repeat(51) })
    );

    expect(result.breakdown.professionalSummary).toBe(10);
  });

  it('should give 30 points for exactly 10 skills', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        skills: Array.from({ length: 10 }, (_, i) => `Skill ${i}`),
      })
    );

    expect(result.breakdown.skills).toBe(30);
  });

  it('should give 20 points for exactly two experience entries', () => {
    const result = calculateAtsScore.execute(createAnalysis({ experience: ['Job 1', 'Job 2'] }));

    expect(result.breakdown.experience).toBe(20);
  });

  it('should give 25 points for exactly three experience entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ experience: ['Job 1', 'Job 2', 'Job 3'] })
    );

    expect(result.breakdown.experience).toBe(25);
  });

  it('should give 10 points for exactly two projects', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ projects: ['Project 1', 'Project 2'] })
    );

    expect(result.breakdown.projects).toBe(10);
  });

  it('should give 2.5 points for one certification', () => {
    const result = calculateAtsScore.execute(createAnalysis({ certifications: ['Certificate 1'] }));

    expect(result.breakdown.certifications).toBe(2.5);
  });

  it('should round a total ending in .5 upwards', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        email: 'candidate@example.com',
        certifications: ['Certificate 1'],
      })
    );

    expect(result.totalScore).toBe(8);
  });

  it('should calculate the combined score from all sections', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        email: 'candidate@example.com',
        phone: '9876543210',
        professionalSummary: 'A'.repeat(50),
        skills: ['React', 'Node.js', 'MongoDB'],
        experience: ['Job 1', 'Job 2'],
        education: ['Degree'],
        projects: ['Project 1'],
        certifications: ['Certificate 1'],
      })
    );

    expect(result.breakdown).toEqual({
      contactInformation: 10,
      professionalSummary: 10,
      skills: 9,
      experience: 20,
      education: 10,
      projects: 5,
      certifications: 2.5,
    });

    expect(result.totalScore).toBe(67);
  });

  it('should not modify the original analysis object', () => {
    const analysis = createAnalysis({
      email: 'candidate@example.com',
      skills: ['React', 'Node.js'],
      experience: ['Developer'],
    });

    const originalAnalysis = structuredClone(analysis);

    calculateAtsScore.execute(analysis);

    expect(analysis).toEqual(originalAnalysis);
  });

  it('should return the same result for repeated execution with the same input', () => {
    const analysis = createAnalysis({
      email: 'candidate@example.com',
      skills: ['React', 'Node.js'],
      projects: ['Project 1'],
    });

    const firstResult = calculateAtsScore.execute(analysis);
    const secondResult = calculateAtsScore.execute(analysis);

    expect(secondResult).toEqual(firstResult);
  });

  it('should return exactly seven breakdown categories', () => {
    const result = calculateAtsScore.execute(createAnalysis());

    expect(Object.keys(result.breakdown).sort()).toEqual([
      'certifications',
      'contactInformation',
      'education',
      'experience',
      'professionalSummary',
      'projects',
      'skills',
    ]);
  });

  it('should ignore empty skills', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ skills: ['React', '', 'Node.js', '   '] })
    );

    expect(result.breakdown.skills).toBe(6);
  });

  it('should ignore duplicate skills regardless of letter case', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        skills: ['React', 'react', 'REACT', 'Node.js'],
      })
    );

    expect(result.breakdown.skills).toBe(6);
  });

  it('should ignore duplicate projects', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        projects: ['Job Portal', 'job portal', 'Job Portal'],
      })
    );

    expect(result.breakdown.projects).toBe(5);
  });

  it('should ignore empty project entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({ projects: ['', 'Project A', '   '] })
    );

    expect(result.breakdown.projects).toBe(5);
  });

  it('should ignore duplicate certifications', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        certifications: ['AWS Certified', 'aws certified'],
      })
    );

    expect(result.breakdown.certifications).toBe(2.5);
  });

  it('should ignore empty certification entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        certifications: ['', 'Certificate A', '   '],
      })
    );

    expect(result.breakdown.certifications).toBe(2.5);
  });

  it('should ignore duplicate experience entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        experience: ['Developer', 'developer'],
      })
    );

    expect(result.breakdown.experience).toBe(10);
  });

  it('should ignore empty experience entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        experience: ['', 'Developer', '   '],
      })
    );

    expect(result.breakdown.experience).toBe(10);
  });

  it('should ignore duplicate education entries', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        education: ['BCA', 'bca'],
      })
    );

    expect(result.breakdown.education).toBe(10);
  });

  it('should return zero for education containing only empty entries', () => {
    const result = calculateAtsScore.execute(createAnalysis({ education: ['', '   '] }));

    expect(result.breakdown.education).toBe(0);
  });

  it('should trim email and phone before checking their values', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        email: ' candidate@example.com ',
        phone: ' 9876543210 ',
      })
    );

    expect(result.breakdown.contactInformation).toBe(10);
  });

  it('should handle arrays containing entries with surrounding whitespace', () => {
    const result = calculateAtsScore.execute(
      createAnalysis({
        skills: [' React ', 'Node.js '],
      })
    );

    expect(result.breakdown.skills).toBe(6);
  });

  it('should handle empty analysis sections without errors', () => {
    expect(() => calculateAtsScore.execute(createAnalysis())).not.toThrow();
  });
});
