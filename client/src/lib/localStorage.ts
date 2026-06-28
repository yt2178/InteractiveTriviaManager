// Client-side storage layer using localStorage
// Replaces the Express backend for GitHub Pages deployment

import type { User, Question, Answer, RetryRequest, SharedQuiz } from "@shared/schema";

// Storage keys
const KEYS = {
  users: "trivia_users",
  questions: "trivia_questions",
  answers: "trivia_answers",
  retryRequests: "trivia_retryRequests",
  sharedQuizzes: "trivia_sharedQuizzes",
  currentUser: "trivia_currentUser",
  nextId: "trivia_nextId",
};

function getItem<T>(key: string, defaultValue: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setItem(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function getNextId(): number {
  const next = getItem<number>(KEYS.nextId, 1);
  setItem(KEYS.nextId, next + 1);
  return next;
}

// Users
export function createUser(user: { username: string; password: string }): User {
  const users = getItem<User[]>(KEYS.users, []);
  if (users.find((u) => u.username === user.username)) {
    throw new Error("שם משתמש כבר קיים");
  }
  const newUser: User = {
    id: getNextId(),
    username: user.username,
    password: user.password,
    isAdmin: false,
    isSuperAdmin: false,
  };
  users.push(newUser);
  setItem(KEYS.users, users);
  return { ...newUser };
}

export function getUser(id: number): User | undefined {
  const users = getItem<User[]>(KEYS.users, []);
  return users.find((u) => u.id === id);
}

export function getUserByUsername(username: string): User | undefined {
  const users = getItem<User[]>(KEYS.users, []);
  return users.find((u) => u.username === username);
}

export function getUsers(): User[] {
  return getItem<User[]>(KEYS.users, []);
}

export function updateUserAdmin(id: number, isAdmin: boolean): User {
  const users = getItem<User[]>(KEYS.users, []);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error("משתמש לא נמצא");
  users[idx] = { ...users[idx], isAdmin };
  setItem(KEYS.users, users);
  return users[idx];
}

export function updateUserSuperAdmin(id: number): User {
  const users = getItem<User[]>(KEYS.users, []);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error("משתמש לא נמצא");
  users[idx] = { ...users[idx], isSuperAdmin: true, isAdmin: true };
  setItem(KEYS.users, users);
  return users[idx];
}

export function deleteUser(id: number): void {
  const users = getItem<User[]>(KEYS.users, []);
  setItem(KEYS.users, users.filter((u) => u.id !== id));
}

export function updateUserSettings(
  id: number,
  username?: string,
  currentPassword?: string,
  newPassword?: string
): User {
  const users = getItem<User[]>(KEYS.users, []);
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error("משתמש לא נמצא");

  const user = users[idx];

  if (currentPassword && newPassword) {
    if (user.password !== currentPassword) {
      throw new Error("סיסמה נוכחית שגויה");
    }
    user.password = newPassword;
  }

  if (username && username !== user.username) {
    const existing = getUserByUsername(username);
    if (existing) throw new Error("שם המשתמש כבר תפוס");
    user.username = username;
  }

  users[idx] = { ...user };
  setItem(KEYS.users, users);
  return users[idx];
}

// Current session
export function getCurrentUser(): User | null {
  return getItem<User | null>(KEYS.currentUser, null);
}

export function setCurrentUser(user: User | null): void {
  setItem(KEYS.currentUser, user);
}

// Questions
export function createQuestion(adminId: number, question: Omit<Question, "id" | "adminId">): Question {
  const questions = getItem<Question[]>(KEYS.questions, []);
  const newQuestion: Question = { ...question, id: getNextId(), adminId };
  questions.push(newQuestion);
  setItem(KEYS.questions, questions);
  return { ...newQuestion };
}

export function getQuestions(adminId: number): Question[] {
  const questions = getItem<Question[]>(KEYS.questions, []);
  return questions.filter((q) => q.adminId === adminId);
}

export function getAllQuestions(): Question[] {
  return getItem<Question[]>(KEYS.questions, []);
}

export function getQuestion(id: number): Question | undefined {
  const questions = getItem<Question[]>(KEYS.questions, []);
  return questions.find((q) => q.id === id);
}

export function updateQuestion(id: number, data: Omit<Question, "id" | "adminId">): Question {
  const questions = getItem<Question[]>(KEYS.questions, []);
  const idx = questions.findIndex((q) => q.id === id);
  if (idx === -1) throw new Error("שאלה לא נמצאה");
  questions[idx] = { ...questions[idx], ...data };
  setItem(KEYS.questions, questions);
  return questions[idx];
}

export function deleteQuestion(id: number): void {
  const questions = getItem<Question[]>(KEYS.questions, []);
  setItem(KEYS.questions, questions.filter((q) => q.id !== id));
}

// Answers
export function saveAnswer(userId: number, questionId: number, selectedAnswer: number): Answer {
  const answers = getItem<Answer[]>(KEYS.answers, []);
  const question = getQuestion(questionId);
  const newAnswer: Answer = {
    id: getNextId(),
    userId,
    questionId,
    selectedAnswer,
    isCorrect: question ? selectedAnswer === question.correctAnswer : false,
    answeredAt: new Date(),
  };
  answers.push(newAnswer);
  setItem(KEYS.answers, answers);
  return { ...newAnswer };
}

export function getUserAnswers(userId: number): Answer[] {
  const answers = getItem<Answer[]>(KEYS.answers, []);
  return answers.filter((a) => a.userId === userId);
}

export function getUserAnsweredQuestions(userId: number): number[] {
  const answers = getItem<Answer[]>(KEYS.answers, []);
  const filtered = answers.filter((a) => a.userId === userId).map((a) => a.questionId);
  return Array.from(new Set(filtered));
}

export function getQuestionStats(questionId: number) {
  const answers = getItem<Answer[]>(KEYS.answers, []);
  const relevant = answers.filter((a) => a.questionId === questionId);
  const distribution: Record<number, number> = {};
  relevant.forEach((a) => {
    distribution[a.selectedAnswer] = (distribution[a.selectedAnswer] || 0) + 1;
  });
  return {
    totalAnswers: relevant.length,
    correctAnswers: relevant.filter((a) => a.isCorrect).length,
    answerDistribution: distribution,
  };
}

export function getUserStats(userId: number) {
  const answers = getItem<Answer[]>(KEYS.answers, []);
  const relevant = answers.filter((a) => a.userId === userId);
  const correct = relevant.filter((a) => a.isCorrect).length;
  return {
    totalAnswers: relevant.length,
    correctAnswers: correct,
    incorrectAnswers: relevant.length - correct,
  };
}

export function getAllStats() {
  const users = getItem<User[]>(KEYS.users, []);
  const questions = getItem<Question[]>(KEYS.questions, []);
  const answers = getItem<Answer[]>(KEYS.answers, []);

  const userStats: Record<number, ReturnType<typeof getUserStats>> = {};
  users.forEach((u) => {
    userStats[u.id] = getUserStats(u.id);
  });

  const questionStats: Record<number, ReturnType<typeof getQuestionStats>> = {};
  questions.forEach((q) => {
    questionStats[q.id] = getQuestionStats(q.id);
  });

  return { userStats, questionStats };
}

// Retry requests
export function createRetryRequest(userId: number, questionId: number): void {
  const requests = getItem<RetryRequest[]>(KEYS.retryRequests, []);
  const newReq: RetryRequest = {
    id: getNextId(),
    userId,
    questionId,
    status: "pending",
    createdAt: new Date(),
  };
  requests.push(newReq);
  setItem(KEYS.retryRequests, requests);
}

export function approveRetryRequest(requestId: number): void {
  const requests = getItem<RetryRequest[]>(KEYS.retryRequests, []);
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx !== -1) {
    requests[idx] = { ...requests[idx], status: "approved" };
    setItem(KEYS.retryRequests, requests);
  }
}

export function getRetryRequests(): RetryRequest[] {
  return getItem<RetryRequest[]>(KEYS.retryRequests, []);
}

// Shared quizzes
export function createSharedQuiz(adminId: number, data: { title: string; description?: string }): SharedQuiz {
  const quizzes = getItem<SharedQuiz[]>(KEYS.sharedQuizzes, []);
  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  const newQuiz: SharedQuiz = {
    id: getNextId(),
    code,
    adminId,
    title: data.title,
    description: data.description || null,
    createdAt: new Date(),
    expiresAt: null,
  };
  quizzes.push(newQuiz);
  setItem(KEYS.sharedQuizzes, quizzes);
  return { ...newQuiz };
}

export function getSharedQuiz(code: string): SharedQuiz | undefined {
  const quizzes = getItem<SharedQuiz[]>(KEYS.sharedQuizzes, []);
  return quizzes.find((q) => q.code === code);
}

export function getAdminSharedQuizzes(adminId: number): SharedQuiz[] {
  const quizzes = getItem<SharedQuiz[]>(KEYS.sharedQuizzes, []);
  return quizzes.filter((q) => q.adminId === adminId);
}

export function deleteSharedQuiz(id: number): void {
  const quizzes = getItem<SharedQuiz[]>(KEYS.sharedQuizzes, []);
  setItem(KEYS.sharedQuizzes, quizzes.filter((q) => q.id !== id));
}

// Seed demo data
export function seedDemoData(): void {
  if (getItem<User[]>(KEYS.users, []).length > 0) return;

  // Create default admin
  const admin: User = {
    id: getNextId(),
    username: "admin",
    password: "admin123",
    isAdmin: true,
    isSuperAdmin: true,
  };
  setItem(KEYS.users, [admin]);

  // Create sample questions
  const sampleQuestions: Omit<Question, "id" | "adminId">[] = [
    {
      question: "מהי עיר הבירה של ישראל?",
      options: ["תל אביב", "ירושלים", "חיפה", "באר שבע"],
      correctAnswer: 1,
      imageUrl: null,
    },
    {
      question: "כמה יבשות יש בעולם?",
      options: ["5", "6", "7", "8"],
      correctAnswer: 2,
      imageUrl: null,
    },
    {
      question: "מי כתב את \"הנסיך הקטן\"?",
      options: ["ויקטור הוגו", "אנטואן דה סנט-אכזופרי", "ז'ול ורן", "אלבר קאמי"],
      correctAnswer: 1,
      imageUrl: null,
    },
  ];

  const questions = sampleQuestions.map((q) => ({ ...q, id: getNextId(), adminId: admin.id }));
  setItem(KEYS.questions, questions);
}
