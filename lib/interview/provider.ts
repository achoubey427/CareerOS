/**
 * Interview AI Provider Abstraction Layer
 *
 * This module defines the public contract (interface) that any interview AI provider
 * must implement. The concrete Gemini implementation is the default, but future
 * providers (OpenAI, Anthropic, local LLMs, etc.) can be swapped without touching
 * any UI or API-route code.
 *
 * Usage:
 *   import { getInterviewProvider } from '@/lib/interview/provider';
 *   const provider = getInterviewProvider();
 *   const questions = await provider.generateQuestion(params);
 */

import {
  generateInterviewQuestions,
  evaluateQuestionAnswer,
  evaluateInterviewSession,
} from '@/lib/gemini-interview';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export interface GenerateQuestionsParams {
  targetRole: string;
  interviewType: 'technical' | 'behavioral' | 'system_design' | 'general';
  difficulty: 'junior' | 'mid' | 'senior' | 'lead';
  durationMinutes: number;
  totalQuestions: number;
  companyName?: string;
  programmingLanguage?: string;
  resumeText?: string;
  jdText?: string;
}

export interface GeneratedQuestion {
  order_index: number;
  question_type: string;
  question_difficulty: string;
  answer_type: string;
  question_text: string;
  expected_answer: string;
  related_skills: string[];
}

export interface GenerateQuestionsResult {
  questions: GeneratedQuestion[];
}

export interface EvaluateAnswerParams {
  questionText: string;
  expectedAnswer: string;
  userAnswer: string;
  questionType: string;
  difficulty: string;
  answerType: string;
}

export interface AnswerEvaluation {
  score: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  follow_up_question: string;
}

export interface SessionQuestionSummary {
  question_text: string;
  question_type: string;
  question_difficulty: string;
  user_answer: string | null;
  feedback: string | null;
  score: number | null;
  strengths: string[];
  improvements: string[];
}

export interface EvaluateSessionParams {
  targetRole: string;
  interviewType: string;
  difficulty: string;
  companyName?: string;
  questions: SessionQuestionSummary[];
}

export interface SessionEvaluation {
  overall_score: number;
  technical_score: number;
  communication_score: number;
  confidence_score: number;
  problem_solving_score: number;
  feedback: string;
  weak_skills: string[];
  strengths: string[];
}

// ─────────────────────────────────────────────
// Provider Interface
// ─────────────────────────────────────────────

export interface InterviewProvider {
  /**
   * Generate a set of tailored interview questions for a session.
   */
  generateQuestion(params: GenerateQuestionsParams): Promise<GenerateQuestionsResult>;

  /**
   * Evaluate a single answer submitted by the candidate.
   */
  evaluateAnswer(params: EvaluateAnswerParams): Promise<AnswerEvaluation>;

  /**
   * Perform the overall post-interview session evaluation.
   */
  generateFeedback(params: EvaluateSessionParams): Promise<SessionEvaluation>;
}

// ─────────────────────────────────────────────
// Gemini Provider Implementation
// ─────────────────────────────────────────────

const geminiProvider: InterviewProvider = {
  async generateQuestion(params: GenerateQuestionsParams): Promise<GenerateQuestionsResult> {
    const result = await generateInterviewQuestions({
      targetRole: params.targetRole,
      interviewType: params.interviewType,
      difficulty: params.difficulty,
      durationMinutes: params.durationMinutes,
      totalQuestions: params.totalQuestions,
      companyName: params.companyName,
      programmingLanguage: params.programmingLanguage,
      resumeText: params.resumeText,
      jdText: params.jdText,
    });
    return { questions: result?.questions ?? [] };
  },

  async evaluateAnswer(params: EvaluateAnswerParams): Promise<AnswerEvaluation> {
    return evaluateQuestionAnswer({
      questionText: params.questionText,
      expectedAnswer: params.expectedAnswer,
      userAnswer: params.userAnswer,
      questionType: params.questionType,
      difficulty: params.difficulty,
      answerType: params.answerType,
    });
  },

  async generateFeedback(params: EvaluateSessionParams): Promise<SessionEvaluation> {
    return evaluateInterviewSession({
      targetRole: params.targetRole,
      interviewType: params.interviewType,
      difficulty: params.difficulty,
      companyName: params.companyName,
      questions: params.questions,
    });
  },
};

// ─────────────────────────────────────────────
// Provider Registry
// ─────────────────────────────────────────────

type ProviderName = 'gemini';

const providerRegistry: Record<ProviderName, InterviewProvider> = {
  gemini: geminiProvider,
};

/**
 * Returns the active interview provider.
 * Reads INTERVIEW_PROVIDER env var (default: 'gemini').
 * Throws clearly if an unknown provider is requested.
 */
export function getInterviewProvider(): InterviewProvider {
  const name = (process.env.INTERVIEW_PROVIDER ?? 'gemini') as ProviderName;
  const provider = providerRegistry[name];
  if (!provider) {
    throw new Error(
      `Unknown INTERVIEW_PROVIDER "${name}". Valid options: ${Object.keys(providerRegistry).join(', ')}`
    );
  }
  return provider;
}

export default getInterviewProvider;
