import type {
  InterviewAnswer,
  InterviewEvaluation,
  InterviewQuestion,
} from '../entities/InterviewSession.js';

export interface InterviewEvaluator {
  evaluate(input: {
    questions: InterviewQuestion[];
    answers: InterviewAnswer[];
  }): Promise<InterviewEvaluation>;
}
