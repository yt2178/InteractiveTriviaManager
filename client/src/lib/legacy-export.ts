import {
  legacyExportSchema,
  type LegacyExportData,
} from "@shared/schema";

const KEYS = {
  users: "trivia_users",
  questions: "trivia_questions",
  answers: "trivia_answers",
  retryRequests: "trivia_retryRequests",
  sharedQuizzes: "trivia_sharedQuizzes",
};

function readLegacyArray(key: string): Record<string, unknown>[] {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`המידע הישן (${key}) אינו JSON תקין`);
  }
  if (!Array.isArray(parsed)) throw new Error(`המידע הישן (${key}) אינו רשימה תקינה`);
  if (parsed.some((entry) => !entry || typeof entry !== "object" || Array.isArray(entry))) {
    throw new Error(`הרשימה הישנה (${key}) מכילה רשומה פגומה`);
  }
  return parsed as Record<string, unknown>[];
}

function legacyDate(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : "invalid-date";
  }
  return value;
}

export function buildLegacyExportData(answerIndexBase: LegacyExportData["answerIndexBase"]): LegacyExportData {
  const users = readLegacyArray(KEYS.users).map((user) => ({
    id: user.id,
    username: user.username,
  }));
  const questions = readLegacyArray(KEYS.questions).map((question) => ({
    id: question.id,
    question: question.question,
    imageUrl: question.imageUrl ?? null,
    options: question.options,
    correctAnswer: question.correctAnswer,
  }));
  const answers = readLegacyArray(KEYS.answers).map((answer) => ({
    userId: answer.userId,
    questionId: answer.questionId,
    selectedAnswer: answer.selectedAnswer,
    answeredAt: legacyDate(answer.answeredAt),
  }));
  const retryRequests = readLegacyArray(KEYS.retryRequests).map((request) => ({
    userId: request.userId,
    questionId: request.questionId,
    status: request.status,
    createdAt: legacyDate(request.createdAt),
  }));
  const sharedQuizzes = readLegacyArray(KEYS.sharedQuizzes).map((quiz) => ({
    id: quiz.id,
    title: quiz.title,
    description: quiz.description ?? null,
    createdAt: legacyDate(quiz.createdAt),
    expiresAt: quiz.expiresAt == null ? null : legacyDate(quiz.expiresAt),
  }));

  return legacyExportSchema.parse({
    format: "trivia-legacy-export",
    version: 1,
    exportedAt: new Date().toISOString(),
    answerIndexBase,
    users,
    questions,
    answers,
    retryRequests,
    sharedQuizzes,
  });
}
