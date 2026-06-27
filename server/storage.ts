import { type User, type Question, type Answer, type InsertUser, type InsertQuestion, type InsertAnswer, type SharedQuiz, type InsertSharedQuiz } from "@shared/schema";
import { comparePasswords, hashPassword } from "./auth";
import session from "express-session";
import MemoryStore from "memorystore";

const SessionStore = MemoryStore(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUserAdmin(id: number, isAdmin: boolean): Promise<User>;
  updateUserSuperAdmin(id: number): Promise<User>;
  deleteUser(id: number): Promise<void>;
  updateUserSettings(
    id: number,
    username?: string,
    currentPassword?: string,
    newPassword?: string
  ): Promise<User>;

  createQuestion(adminId: number, question: InsertQuestion): Promise<Question>;
  getQuestions(adminId: number): Promise<Question[]>;
  getAllQuestions(): Promise<Question[]>;
  deleteQuestion(id: number): Promise<void>;
  updateQuestion(id: number, data: InsertQuestion): Promise<Question>;

  saveAnswer(userId: number, questionId: number, selectedAnswer: number): Promise<Answer>;
  getUserAnswers(userId: number): Promise<Answer[]>;
  getQuestionStats(questionId: number): Promise<{
    totalAnswers: number;
    correctAnswers: number;
    answerDistribution: Record<number, number>;
  }>;
  getUserStats(userId: number): Promise<{
    totalAnswers: number;
    correctAnswers: number;
    incorrectAnswers: number;
  }>;
  getUserAnsweredQuestions(userId: number): Promise<number[]>;
  createRetryRequest(userId: number, questionId: number): Promise<void>;
  approveRetryRequest(requestId: number): Promise<void>;
  getRetryRequests(): Promise<any[]>;
  getAllStats(): Promise<{
    userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }>;
    questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }>;
  }>;

  createSharedQuiz(adminId: number, data: InsertSharedQuiz): Promise<SharedQuiz>;
  getSharedQuiz(code: string): Promise<SharedQuiz | undefined>;
  getAdminSharedQuizzes(adminId: number): Promise<SharedQuiz[]>;
  deleteSharedQuiz(id: number): Promise<void>;

  sessionStore: session.Store;
}

export class MemStorage implements IStorage {
  private users: Map<number, User> = new Map();
  private questions: Map<number, Question> = new Map();
  private answers: Map<number, Answer> = new Map();
  private retryRequests: Map<number, any> = new Map();
  private sharedQuizzes: Map<number, SharedQuiz> = new Map();
  
  private userIdCounter = 1;
  private questionIdCounter = 1;
  private answerIdCounter = 1;
  private retryRequestIdCounter = 1;
  private sharedQuizIdCounter = 1;
  
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new SessionStore({
      checkPeriod: 86400000, // prune expired entries every 24h
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    for (const user of Array.from(this.users.values())) {
      if (user.username === username) return user;
    }
    return undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.userIdCounter++;
    const user: User = {
      id,
      username: insertUser.username,
      password: insertUser.password,
      isAdmin: false,
      isSuperAdmin: false,
    };
    this.users.set(id, user);
    return user;
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async updateUserAdmin(id: number, isAdmin: boolean): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("משתמש לא נמצא");
    user.isAdmin = isAdmin;
    this.users.set(id, user);
    return user;
  }

  async updateUserSuperAdmin(id: number): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("משתמש לא נמצא");
    user.isSuperAdmin = true;
    user.isAdmin = true;
    this.users.set(id, user);
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    this.users.delete(id);
  }

  async updateUserSettings(
    id: number,
    username?: string,
    currentPassword?: string,
    newPassword?: string
  ): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error("משתמש לא נמצא");

    if (currentPassword && newPassword) {
      if (!(await comparePasswords(currentPassword, user.password))) {
        throw new Error("סיסמה נוכחית שגויה");
      }
      user.password = await hashPassword(newPassword);
    }

    if (username && username !== user.username) {
      const existing = await this.getUserByUsername(username);
      if (existing) {
        throw new Error("שם המשתמש כבר תפוס");
      }
      user.username = username;
    }

    this.users.set(id, user);
    return user;
  }

  async createQuestion(adminId: number, insertQuestion: InsertQuestion): Promise<Question> {
    const id = this.questionIdCounter++;
    const question: Question = {
      id,
      adminId,
      question: insertQuestion.question,
      options: insertQuestion.options as string[],
      correctAnswer: insertQuestion.correctAnswer,
      imageUrl: insertQuestion.imageUrl || null,
    };
    this.questions.set(id, question);
    return question;
  }

  async getQuestions(adminId: number): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(q => q.adminId === adminId);
  }

  async getAllQuestions(): Promise<Question[]> {
    return Array.from(this.questions.values());
  }

  async deleteQuestion(id: number): Promise<void> {
    this.questions.delete(id);
  }

  async updateQuestion(id: number, data: InsertQuestion): Promise<Question> {
    const question = this.questions.get(id);
    if (!question) throw new Error("שאלה לא נמצאה");
    
    question.question = data.question;
    question.options = data.options as string[];
    question.correctAnswer = data.correctAnswer;
    question.imageUrl = data.imageUrl || null;
    
    this.questions.set(id, question);
    return question;
  }

  async saveAnswer(userId: number, questionId: number, selectedAnswer: number): Promise<Answer> {
    const question = this.questions.get(questionId);
    if (!question) throw new Error("שאלה לא נמצאה");

    const id = this.answerIdCounter++;
    const isCorrect = selectedAnswer === question.correctAnswer;
    
    const answer: Answer = {
      id,
      userId,
      questionId,
      selectedAnswer,
      isCorrect,
      answeredAt: new Date(),
    };
    
    this.answers.set(id, answer);
    return answer;
  }

  async getUserAnswers(userId: number): Promise<Answer[]> {
    return Array.from(this.answers.values()).filter(a => a.userId === userId);
  }

  async getUserAnsweredQuestions(userId: number): Promise<number[]> {
    const userAnswers = await this.getUserAnswers(userId);
    return userAnswers.map(a => a.questionId);
  }

  async getQuestionStats(questionId: number): Promise<{
    totalAnswers: number;
    correctAnswers: number;
    answerDistribution: Record<number, number>;
  }> {
    const questionAnswers = Array.from(this.answers.values()).filter(a => a.questionId === questionId);

    const totalAnswers = questionAnswers.length;
    const correctAnswers = questionAnswers.filter(a => a.isCorrect).length;
    const answerDistribution = questionAnswers.reduce((acc, answer) => {
      acc[answer.selectedAnswer] = (acc[answer.selectedAnswer] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    return {
      totalAnswers,
      correctAnswers,
      answerDistribution,
    };
  }

  async getUserStats(userId: number): Promise<{
    totalAnswers: number;
    correctAnswers: number;
    incorrectAnswers: number;
  }> {
    const userAnswers = await this.getUserAnswers(userId);
    const totalAnswers = userAnswers.length;
    const correctAnswers = userAnswers.filter(a => a.isCorrect).length;
    const incorrectAnswers = totalAnswers - correctAnswers;

    return {
      totalAnswers,
      correctAnswers,
      incorrectAnswers,
    };
  }

  async createRetryRequest(userId: number, questionId: number): Promise<void> {
    const id = this.retryRequestIdCounter++;
    this.retryRequests.set(id, {
      id,
      userId,
      questionId,
      status: 'pending'
    });
  }

  async approveRetryRequest(requestId: number): Promise<void> {
    const request = this.retryRequests.get(requestId);
    if (request) {
      request.status = 'approved';
      this.retryRequests.set(requestId, request);
    }
  }

  async getRetryRequests(): Promise<any[]> {
    return Array.from(this.retryRequests.values());
  }

  async getAllStats(): Promise<{
    userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }>;
    questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }>;
  }> {
    const allAnswers = Array.from(this.answers.values());
    
    const userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }> = {};
    const questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }> = {};
    
    for (const answer of allAnswers) {
      if (!userStats[answer.userId]) {
        userStats[answer.userId] = { totalAnswers: 0, correctAnswers: 0, incorrectAnswers: 0 };
      }
      userStats[answer.userId].totalAnswers++;
      if (answer.isCorrect) {
        userStats[answer.userId].correctAnswers++;
      } else {
        userStats[answer.userId].incorrectAnswers++;
      }
      
      if (!questionStats[answer.questionId]) {
        questionStats[answer.questionId] = { totalAnswers: 0, correctAnswers: 0, answerDistribution: {} };
      }
      questionStats[answer.questionId].totalAnswers++;
      if (answer.isCorrect) {
        questionStats[answer.questionId].correctAnswers++;
      }
      questionStats[answer.questionId].answerDistribution[answer.selectedAnswer] = 
        (questionStats[answer.questionId].answerDistribution[answer.selectedAnswer] || 0) + 1;
    }
    
    return { userStats, questionStats };
  }

  async createSharedQuiz(adminId: number, data: InsertSharedQuiz): Promise<SharedQuiz> {
    const id = this.sharedQuizIdCounter++;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const quiz: SharedQuiz = {
      id,
      adminId,
      code,
      title: data.title,
      description: data.description || null,
      createdAt: new Date(),
      expiresAt: data.expiresAt || null,
    };
    
    this.sharedQuizzes.set(id, quiz);
    return quiz;
  }

  async getSharedQuiz(code: string): Promise<SharedQuiz | undefined> {
    for (const quiz of Array.from(this.sharedQuizzes.values())) {
      if (quiz.code === code) return quiz;
    }
    return undefined;
  }

  async getAdminSharedQuizzes(adminId: number): Promise<SharedQuiz[]> {
    return Array.from(this.sharedQuizzes.values()).filter(q => q.adminId === adminId);
  }

  async deleteSharedQuiz(id: number): Promise<void> {
    this.sharedQuizzes.delete(id);
  }
}

export const storage = new MemStorage();
