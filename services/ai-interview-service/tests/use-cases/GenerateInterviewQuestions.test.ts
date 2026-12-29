import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GenerateInterviewQuestions } from '../../src/application/use-cases/GenerateInterviewQuestions.js';

import type { InterviewQuestionGenerator } from '../../src/domain/repositories/InterviewQuestionGenerator.js';

describe('GenerateInterviewQuestions', () => {
  let useCase: GenerateInterviewQuestions;

  let questionGenerator: {
    generate: ReturnType<typeof vi.fn>;
  };

  const generatedQuestions = [
    {
      questionNumber: 1,
      question: 'Tell me about yourself.',
      category: 'Introduction',
      type: 'INTRODUCTION' as const,
      difficulty: 'EASY' as const,
      expectedSkills: [],
    },
    {
      questionNumber: 2,
      question: 'Explain JavaScript closures.',
      category: 'Technical',
      type: 'THEORY' as const,
      difficulty: 'MEDIUM' as const,
      expectedSkills: ['JavaScript'],
    },
  ];

  const validInput = {
    jobTitle: 'Full Stack Developer',
    jobDescription:
      'We are looking for a developer with React, Node.js, Express and MongoDB experience.',
    experienceMin: 0,
    experienceMax: 1,
  };

  const execute = (overrides: Partial<typeof validInput> = {}) =>
    useCase.execute({
      ...validInput,
      ...overrides,
    });

  beforeEach(() => {
    questionGenerator = {
      generate: vi.fn().mockResolvedValue(generatedQuestions),
    };

    useCase = new GenerateInterviewQuestions(
      questionGenerator as unknown as InterviewQuestionGenerator
    );
  });

  it('should generate interview questions successfully', async () => {
    const result = await execute();

    expect(result).toEqual(generatedQuestions);
  });

  it('should pass the job title to the question generator', async () => {
    await execute();

    expect(questionGenerator.generate).toHaveBeenCalledWith(
      'Full Stack Developer',
      validInput.jobDescription,
      'EASY'
    );
  });

  it('should trim whitespace from the job title', async () => {
    await execute({ jobTitle: '  Full Stack Developer  ' });

    expect(questionGenerator.generate).toHaveBeenCalledWith(
      'Full Stack Developer',
      validInput.jobDescription,
      'EASY'
    );
  });

  it('should trim whitespace from the job description', async () => {
    const jobDescription = `  ${validInput.jobDescription}  `;

    await execute({ jobDescription });

    expect(questionGenerator.generate).toHaveBeenCalledWith(
      validInput.jobTitle,
      validInput.jobDescription,
      'EASY'
    );
  });

  it('should reject an empty job title', async () => {
    await expect(execute({ jobTitle: '' })).rejects.toThrow('Job title is required');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should reject a whitespace-only job title', async () => {
    await expect(execute({ jobTitle: '   ' })).rejects.toThrow('Job title is required');

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should reject an empty job description', async () => {
    await expect(execute({ jobDescription: '' })).rejects.toThrow(
      'Job description must contain at least 50 characters'
    );
  });

  it('should reject a whitespace-only job description', async () => {
    await expect(execute({ jobDescription: '   ' })).rejects.toThrow(
      'Job description must contain at least 50 characters'
    );
  });

  it('should reject a job description shorter than 50 characters', async () => {
    await expect(execute({ jobDescription: 'A'.repeat(49) })).rejects.toThrow(
      'Job description must contain at least 50 characters'
    );

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should accept a job description containing exactly 50 characters', async () => {
    const jobDescription = 'A'.repeat(50);

    await execute({ jobDescription });

    expect(questionGenerator.generate).toHaveBeenCalledWith(
      validInput.jobTitle,
      jobDescription,
      'EASY'
    );
  });

  it('should accept a job description containing exactly 15000 characters', async () => {
    const jobDescription = 'A'.repeat(15000);

    await execute({ jobDescription });

    expect(questionGenerator.generate).toHaveBeenCalledWith(
      validInput.jobTitle,
      jobDescription,
      'EASY'
    );
  });

  it('should reject a job description exceeding 15000 characters', async () => {
    await expect(execute({ jobDescription: 'A'.repeat(15001) })).rejects.toThrow(
      'Job description is too long'
    );

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it.each([
    [0, 1, 'EASY'],
    [1, 2, 'MEDIUM'],
    [4, 6, 'HARD'],
  ] as const)(
    'should select %s-%s years experience as %s difficulty',
    async (experienceMin, experienceMax, expectedDifficulty) => {
      await execute({ experienceMin, experienceMax });

      expect(questionGenerator.generate).toHaveBeenCalledWith(
        validInput.jobTitle,
        validInput.jobDescription,
        expectedDifficulty
      );
    }
  );

  it.each([
    [-1, 2],
    [5, 2],
    [NaN, 2],
    [0, Infinity],
    [0, NaN],
  ])('should reject invalid experience range %s to %s', async (experienceMin, experienceMax) => {
    await expect(execute({ experienceMin, experienceMax })).rejects.toThrow();

    expect(questionGenerator.generate).not.toHaveBeenCalled();
  });

  it('should propagate question generator errors', async () => {
    const error = new Error('AI question generation failed');

    questionGenerator.generate.mockRejectedValue(error);

    await expect(execute()).rejects.toBe(error);
  });

  it('should return generated questions without modifying them', async () => {
    const result = await execute();

    expect(result).toBe(generatedQuestions);
  });
});
