import { determineInterviewDifficulty } from '../../domain/entities/InterviewQuestion.js';

import type { GenerateQuestionsInput } from '../../domain/entities/InterviewQuestion.js';

import type { InterviewQuestionGenerator } from '../../domain/repositories/InterviewQuestionGenerator.js';

export class GenerateInterviewQuestions {
  constructor(private readonly questionGenerator: InterviewQuestionGenerator) {}

  async execute(
    input: GenerateQuestionsInput & {
      experienceMin: number;
      experienceMax: number;
    }
  ) {
    const jobTitle = input.jobTitle?.trim();
    const jobDescription = input.jobDescription?.trim();

    if (!jobTitle) {
      throw new Error('Job title is required');
    }

    if (!jobDescription || jobDescription.length < 50) {
      throw new Error('Job description must contain at least 50 characters');
    }

    if (jobDescription.length > 15000) {
      throw new Error('Job description is too long');
    }

    const difficulty = determineInterviewDifficulty(input.experienceMin, input.experienceMax);

    return this.questionGenerator.generate(jobTitle, jobDescription, difficulty);
  }
}
