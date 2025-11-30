import { users, questions, answers, type User, type Question, type Answer, type InsertUser, type InsertQuestion, type InsertAnswer, retryRequests, sharedQuizzes, type SharedQuiz, type InsertSharedQuiz } from "@shared/schema";
import { db } from "./db";
import { eq, and } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { comparePasswords, hashPassword } from "./auth";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUserAdmin(id: number, isAdmin: boolean): Promise<User>;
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
  getUserAnsweredQuestions(userId: number): Promise<number[]>; // Added getUserAnsweredQuestions
  createRetryRequest(userId: number, questionId: number): Promise<void>; // Added createRetryRequest
  approveRetryRequest(requestId: number): Promise<void>; // Added approveRetryRequest
  getRetryRequests(): Promise<any[]>; // Added getRetryRequests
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

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async updateUserAdmin(id: number, isAdmin: boolean): Promise<User> {
    const [user] = await db.update(users)
      .set({ isAdmin })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async updateUserSettings(
    id: number,
    username?: string,
    currentPassword?: string,
    newPassword?: string
  ): Promise<User> {
    const user = await this.getUser(id);
    if (!user) throw new Error("משתמש לא נמצא");

    const updates: Partial<User> = {};

    if (currentPassword && newPassword) {
      if (!(await comparePasswords(currentPassword, user.password))) {
        throw new Error("סיסמה נוכחית שגויה");
      }
      updates.password = await hashPassword(newPassword);
    }

    if (username && username !== user.username) {
      const existing = await this.getUserByUsername(username);
      if (existing) {
        throw new Error("שם המשתמש כבר תפוס");
      }
      updates.username = username;
    }

    if (Object.keys(updates).length === 0) {
      return user;
    }

    const [updated] = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async createQuestion(adminId: number, insertQuestion: InsertQuestion): Promise<Question> {
    const questionData = {
      adminId,
      question: insertQuestion.question,
      options: insertQuestion.options as string[],
      correctAnswer: insertQuestion.correctAnswer,
      imageUrl: insertQuestion.imageUrl || null,
    };

    const [question] = await db.insert(questions)
      .values(questionData)
      .returning();
    return question;
  }

  async getQuestions(adminId: number): Promise<Question[]> {
    return db.select().from(questions).where(eq(questions.adminId, adminId));
  }

  async getAllQuestions(): Promise<Question[]> {
    return db.select().from(questions);
  }

  async deleteQuestion(id: number): Promise<void> {
    await db.delete(questions).where(eq(questions.id, id));
  }

  async updateQuestion(id: number, data: InsertQuestion): Promise<Question> {
    const updateData = {
      question: data.question,
      options: data.options as string[],
      correctAnswer: data.correctAnswer,
      imageUrl: data.imageUrl || null,
    };
    
    const [question] = await db
      .update(questions)
      .set(updateData)
      .where(eq(questions.id, id))
      .returning();
    return question;
  }

  async saveAnswer(userId: number, questionId: number, selectedAnswer: number): Promise<Answer> {
    const question = await db.select().from(questions).where(eq(questions.id, questionId)).then(rows => rows[0]);
    if (!question) throw new Error("שאלה לא נמצאה");

    const isCorrect = selectedAnswer === question.correctAnswer;

    const [answer] = await db.insert(answers)
      .values({
        userId,
        questionId,
        selectedAnswer,
        isCorrect,
      })
      .returning();

    return answer;
  }

  async getUserAnswers(userId: number): Promise<Answer[]> {
    return await db.select().from(answers).where(eq(answers.userId, userId));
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
    const questionAnswers = await db.select().from(answers)
      .where(eq(answers.questionId, questionId));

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
    await db.insert(retryRequests).values({
      userId,
      questionId,
      status: 'pending'
    });
  }

  async approveRetryRequest(requestId: number): Promise<void> {
    await db.update(retryRequests)
      .set({ status: 'approved' })
      .where(eq(retryRequests.id, requestId));
  }

  async getRetryRequests(): Promise<any[]> {
    return await db.select().from(retryRequests);
  }

  async getAllStats(): Promise<{
    userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }>;
    questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }>;
  }> {
    const allAnswers = await db.select().from(answers);
    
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
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    const [quiz] = await db.insert(sharedQuizzes).values({
      ...data,
      code,
      adminId,
    }).returning();
    return quiz;
  }

  async getSharedQuiz(code: string): Promise<SharedQuiz | undefined> {
    const [quiz] = await db.select().from(sharedQuizzes).where(eq(sharedQuizzes.code, code));
    return quiz;
  }

  async getAdminSharedQuizzes(adminId: number): Promise<SharedQuiz[]> {
    return db.select().from(sharedQuizzes).where(eq(sharedQuizzes.adminId, adminId));
  }

  async deleteSharedQuiz(id: number): Promise<void> {
    await db.delete(sharedQuizzes).where(eq(sharedQuizzes.id, id));
  }
}

export const storage = new DatabaseStorage();