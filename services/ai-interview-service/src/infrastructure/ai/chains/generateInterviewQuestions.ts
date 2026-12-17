import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';

import { questionGenerationPrompt } from '../prompts/questionGenerationPrompt.js';

import type { InterviewQuestionGenerator } from '../../../domain/repositories/InterviewQuestionGenerator.js';

import type {
  InterviewQuestion,
  QuestionDifficulty,
} from '../../../domain/entities/InterviewQuestion.js';

const InterviewQuestionSchema = z.object({
  questionNumber: z.number().int().min(1).max(5),
  question: z.string().min(10),
  category: z.string().min(1),
  type: z.enum(['INTRODUCTION', 'THEORY', 'CODING', 'PRACTICAL', 'PROBLEM_SOLVING']),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  expectedSkills: z.array(z.string()),
});

const InterviewQuestionsSchema = z.object({
  questions: z.array(InterviewQuestionSchema).length(5),
});

const groqApiKey = process.env.GROQ_API_KEY;

if (!groqApiKey) {
  throw new Error('GROQ_API_KEY is missing. Check your AI Interview Service .env file.');
}

const model = new ChatGroq({
  model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  temperature: 0.8,
  apiKey: groqApiKey,
});

const structuredModel = model.withStructuredOutput(InterviewQuestionsSchema, {
  name: 'interview_questions',
});

const questionGenerationChain = questionGenerationPrompt.pipe(structuredModel);

const expectedQuestionTypes = [
  'INTRODUCTION',
  'THEORY',
  'CODING',
  'PRACTICAL',
  'PROBLEM_SOLVING',
] as const;

export class LangChainInterviewQuestionGenerator implements InterviewQuestionGenerator {
  async generate(
    jobTitle: string,
    jobDescription: string,
    difficulty: QuestionDifficulty
  ): Promise<InterviewQuestion[]> {
    const result = await questionGenerationChain.invoke({
      jobTitle,
      jobDescription,
      difficulty,
    });

    const orderedQuestions = result.questions.map((question, index) => {
      const expectedType = expectedQuestionTypes[index];

      if (question.type !== expectedType) {
        throw new Error(`AI generated an invalid question type at position ${index + 1}`);
      }

      const expectedDifficulty = index === 0 ? 'EASY' : difficulty;

      if (question.difficulty !== expectedDifficulty) {
        throw new Error(
          `AI generated an invalid difficulty for question ${index + 1}. ` +
            `Expected ${expectedDifficulty}, received ${question.difficulty}`
        );
      }

      return {
        ...question,
        questionNumber: index + 1,
      };
    });

    return orderedQuestions;
  }
}
