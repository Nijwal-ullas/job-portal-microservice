import type { InterviewQuestion, QuestionDifficulty } from '../entities/InterviewQuestion.js';

export interface InterviewQuestionGenerator {
  generate(
    jobTitle: string,
    jobDescription: string,
    difficulty: QuestionDifficulty
  ): Promise<InterviewQuestion[]>;
}
