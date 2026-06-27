import { pgTable, text, serial, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  isSuperAdmin: boolean("is_super_admin").notNull().default(false),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").notNull(),
  question: text("question").notNull(),
  imageUrl: text("image_url"),
  options: jsonb("options").$type<string[]>().notNull(),
  correctAnswer: integer("correct_answer").notNull(),
});

export const answers = pgTable("answers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  questionId: integer("question_id").notNull(),
  selectedAnswer: integer("selected_answer").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: timestamp("answered_at").defaultNow().notNull(),
});

export const retryRequests = pgTable("retry_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  questionId: integer("question_id").notNull(),
  status: text("status").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sharedQuizzes = pgTable("shared_quizzes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  adminId: integer("admin_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
});


export const insertUserSchema = z.object({
  username: z.string().min(1, "נדרש שם משתמש"),
  password: z.string().min(6, "הסיסמה חייבת להכיל לפחות 6 תווים"),
  confirmPassword: z.string().min(6, "נדרש אימות סיסמה"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "הסיסמאות אינן תואמות",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  username: z.string().min(1, "נדרש שם משתמש"),
  password: z.string().min(1, "נדרשה סיסמה"),
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
  adminId: true,
});

export const insertAnswerSchema = createInsertSchema(answers).omit({
  id: true,
  isCorrect: true,
  answeredAt: true,
});

export const insertSharedQuizSchema = createInsertSchema(sharedQuizzes).omit({
  id: true,
  code: true,
  adminId: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Answer = typeof answers.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertAnswer = z.infer<typeof insertAnswerSchema>;
export type RetryRequest = typeof retryRequests.$inferSelect;
export type SharedQuiz = typeof sharedQuizzes.$inferSelect;
export type InsertSharedQuiz = z.infer<typeof insertSharedQuizSchema>;