import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';

import { interviewEvaluationPrompt } from '../prompts/interviewEvaluationPrompt.js';

import type { InterviewEvaluator } from '../../../domain/repositories/InterviewEvaluator.js';

import type { InterviewEvaluation } from '../../../domain/entities/InterviewSession.js';

const QuestionEvaluationSchema = z.object({
  questionNumber: z.number().int().min(2).max(5),
  score: z.number().min(0).max(25),
  maxScore: z.literal(25),
  technicalAccuracy: z.number().min(0).max(100),
  relevance: z.number().min(0).max(100),
  completeness: z.number().min(0).max(100),
  feedback: z.string().min(1),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
});

const InterviewEvaluationSchema = z.object({
  totalScore: z.number().min(0).max(100),
  summary: z.string().min(1),
  overallStrengths: z.array(z.string()),
  areasForImprovement: z.array(z.string()),
  questionEvaluations: z.array(QuestionEvaluationSchema).length(4),
});

const groqApiKey = process.env.GROQ_API_KEY;

if (!groqApiKey) {
  throw new Error('GROQ_API_KEY is missing. Check your AI Interview Service .env file.');
}

const model = new ChatGroq({
  model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
  temperature: 0,
  apiKey: groqApiKey,
});

const structuredModel = model.withStructuredOutput(InterviewEvaluationSchema, {
  name: 'interview_evaluation',
});

const interviewEvaluationChain = interviewEvaluationPrompt.pipe(structuredModel);

export class LangChainInterviewEvaluator implements InterviewEvaluator {
  async evaluate(input: {
    questions: InterviewEvaluationInputQuestion[];
    answers: InterviewEvaluationInputAnswer[];
  }): Promise<InterviewEvaluation> {
    const scoredQuestions = input.questions.filter((question) => question.type !== 'INTRODUCTION');

    if (scoredQuestions.length !== 4) {
      throw new Error('Interview evaluation requires exactly four scored questions');
    }

    const scoredQuestionNumbers = scoredQuestions
      .map((question) => question.questionNumber)
      .sort((a, b) => a - b);

    if (scoredQuestionNumbers.join(',') !== '2,3,4,5') {
      throw new Error('Interview must contain scored questions numbered 2, 3, 4, and 5');
    }

    const result = await interviewEvaluationChain.invoke({
      questions: JSON.stringify(input.questions),
      answers: JSON.stringify(input.answers),
    });

    const evaluatedQuestionNumbers = result.questionEvaluations
      .map((item) => item.questionNumber)
      .sort((a, b) => a - b);

    if (evaluatedQuestionNumbers.join(',') !== '2,3,4,5') {
      throw new Error('AI evaluation must contain questions 2, 3, 4, and 5 exactly once');
    }

    const calculatedTotal = result.questionEvaluations.reduce(
      (total, item) => total + item.score,
      0
    );

    if (Math.abs(calculatedTotal - result.totalScore) > 0.01) {
      throw new Error('AI evaluation total score does not match the question scores');
    }

    return result;
  }
}

type InterviewEvaluationInputQuestion = {
  questionNumber: number;
  question: string;
  category: string;
  type: string;
  difficulty: string;
  expectedSkills: string[];
};

type InterviewEvaluationInputAnswer = {
  questionNumber: number;
  answer: string;
  submittedAt?: Date;
};
