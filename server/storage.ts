import { users, questions, type User, type Question, type InsertUser, type InsertQuestion } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  createQuestion(adminId: number, question: InsertQuestion): Promise<Question>;
  getQuestions(adminId: number): Promise<Question[]>;
  getAllQuestions(): Promise<Question[]>;

  sessionStore: session.SessionStore;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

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
      .values({ ...insertUser, isAdmin: true })
      .returning();
    return user;
  }

  async createQuestion(adminId: number, insertQuestion: InsertQuestion): Promise<Question> {
    const [question] = await db.insert(questions)
      .values({ ...insertQuestion, adminId })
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