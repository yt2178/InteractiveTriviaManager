import { users, questions, type User, type Question, type InsertUser, type InsertQuestion } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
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
    // Get the current user to verify the password
    const user = await this.getUser(id);
    if (!user) throw new Error("משתמש לא נמצא");

    const updates: Partial<User> = {};

    // Verify and update password if provided
    if (currentPassword && newPassword) {
      if (!(await comparePasswords(currentPassword, user.password))) {
        throw new Error("סיסמה נוכחית שגויה");
      }
      updates.password = await hashPassword(newPassword);
    }

    // Update username if provided
    if (username && username !== user.username) {
      const existing = await this.getUserByUsername(username);
      if (existing) {
        throw new Error("שם המשתמש כבר תפוס");
      }
      updates.username = username;
    }

    // If no updates, return the current user
    if (Object.keys(updates).length === 0) {
      return user;
    }

    // Apply the updates
    const [updated] = await db.update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  async createQuestion(adminId: number, insertQuestion: InsertQuestion): Promise<Question> {
    const [question] = await db.insert(questions)
      .values({
        question: insertQuestion.question,
        imageUrl: insertQuestion.imageUrl,
        options: insertQuestion.options,
        correctAnswer: insertQuestion.correctAnswer,
        adminId: adminId,
      })
      .returning();
    return question;
  }

  async getQuestions(adminId: number): Promise<Question[]> {
    return db.select().from(questions).where(eq(questions.adminId, adminId));
  }

  async getAllQuestions(): Promise<Question[]> {
    return db.select().from(questions);
  }
}

export const storage = new DatabaseStorage();