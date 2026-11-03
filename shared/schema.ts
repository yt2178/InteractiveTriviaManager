import { sql } from "drizzle-orm";
import { pgTable, text, serial, integer, boolean, jsonb, timestamp, index, uniqueIndex, varchar, json } from "drizzle-orm/pg-core";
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
  adminId: integer("admin_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  imageUrl: text("image_url"),
  options: jsonb("options").$type<string[]>().notNull(),
  correctAnswer: integer("correct_answer").notNull(),
});

export const answers = pgTable("answers", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedAnswer: integer("selected_answer").notNull(),
  isCorrect: boolean("is_correct").notNull(),
  answeredAt: timestamp("answered_at").defaultNow().notNull(),
}, (table) => ({
  userQuestionIdx: index("answers_user_question_idx").on(table.userId, table.questionId),
}));

export const retryRequests = pgTable("retry_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: integer("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userQuestionIdx: index("retry_requests_user_question_idx").on(table.userId, table.questionId),
  oneOpenRequest: uniqueIndex("retry_requests_one_open_idx")
    .on(table.userId, table.questionId)
    .where(sql`${table.status} IN ('pending', 'approved')`),
}));

export const sharedQuizzes = pgTable("shared_quizzes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  adminId: integer("admin_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
});

export const userSessions = pgTable("user_sessions", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire").notNull(),
}, (table) => ({
  expireIdx: index("user_sessions_expire_idx").on(table.expire),
}));

export const insertUserSchema = z.object({
  username: z.string().trim().min(2, "שם המשתמש חייב להכיל לפחות 2 תווים").max(40, "שם המשתמש ארוך מדי"),
  password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים").max(128, "הסיסמה ארוכה מדי"),
  confirmPassword: z.string().min(8, "נדרש אימות סיסמה").max(128),
  adminBootstrapToken: z.string().max(256).optional(),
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
}).extend({
  question: z.string().trim().min(3, "השאלה קצרה מדי").max(1000, "השאלה ארוכה מדי"),
  imageUrl: z.string().max(2048).nullable().optional(),
  options: z.array(z.string().trim().min(1, "יש למלא את כל התשובות").max(300)).length(4, "נדרשות בדיוק ארבע תשובות"),
  correctAnswer: z.number().int().min(1).max(4),
});

export const insertAnswerSchema = z.object({
  questionId: z.number().int().positive(),
  selectedAnswer: z.number().int().min(0).max(3),
});

export const insertSharedQuizSchema = createInsertSchema(sharedQuizzes).omit({
  id: true,
  code: true,
  adminId: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type SafeUser = Pick<User, "id" | "username" | "isAdmin" | "isSuperAdmin">;
export type Question = typeof questions.$inferSelect;
export type PublicQuestion = Omit<Question, "correctAnswer">;
export type Answer = typeof answers.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type InsertAnswer = z.infer<typeof insertAnswerSchema>;
export type RetryRequest = typeof retryRequests.$inferSelect;
export type SharedQuiz = typeof sharedQuizzes.$inferSelect;
export type InsertSharedQuiz = z.infer<typeof insertSharedQuizSchema>;