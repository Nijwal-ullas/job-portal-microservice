export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';

export type InterviewQuestionType =
  'INTRODUCTION' | 'THEORY' | 'CODING' | 'PRACTICAL' | 'PROBLEM_SOLVING';

export interface InterviewQuestion {
  questionNumber: number;
  question: string;
  category: string;
  type: InterviewQuestionType;
  difficulty: QuestionDifficulty;
  expectedSkills: string[];
}

export interface GenerateQuestionsInput {
  jobTitle: string;
  jobDescription: string;
}

export interface GenerateQuestionsOutput {
  questions: InterviewQuestion[];
}

export const determineInterviewDifficulty = (
  experienceMin: number,
  experienceMax: number
): QuestionDifficulty => {
  if (
    !Number.isFinite(experienceMin) ||
    !Number.isFinite(experienceMax) ||
    experienceMin < 0 ||
    experienceMax < experienceMin
  ) {
    throw new Error('Invalid job experience requirements');
  }

  const averageExperience = (experienceMin + experienceMax) / 2;

  if (averageExperience < 1.5) {
    return 'EASY';
  }

  if (averageExperience < 5) {
    return 'MEDIUM';
  }

  return 'HARD';
};
