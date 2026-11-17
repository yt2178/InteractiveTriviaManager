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

export const legacyImportBatches = pgTable("legacy_import_batches", {
  id: serial("id").primaryKey(),
  fingerprint: text("fingerprint").notNull().unique(),
  importedBy: integer("imported_by").references(() => users.id, { onDelete: "set null" }),
  importedAt: timestamp("imported_at").defaultNow().notNull(),
});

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

const legacyDateSchema = z.string().refine((value) => Number.isFinite(Date.parse(value)), "תאריך לא תקין");
const legacyUserSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().trim().min(2).max(40),
}).strict();
const legacyQuestionSchema = z.object({
  id: z.number().int().positive(),
  question: z.string().trim().min(3).max(1000),
  imageUrl: z.string().max(2048).nullable().optional(),
  options: z.array(z.string().trim().min(1).max(300)).length(4),
  correctAnswer: z.number().int().min(0).max(4),
}).strict();
const legacyAnswerSchema = z.object({
  userId: z.number().int().positive(),
  questionId: z.number().int().positive(),
  selectedAnswer: z.number().int().min(0).max(3),
  answeredAt: legacyDateSchema,
}).strict();
const legacyRetryRequestSchema = z.object({
  userId: z.number().int().positive(),
  questionId: z.number().int().positive(),
  status: z.enum(["pending", "approved", "rejected", "used"]),
  createdAt: legacyDateSchema,
}).strict();
const legacySharedQuizSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  createdAt: legacyDateSchema,
  expiresAt: legacyDateSchema.nullable().optional(),
}).strict();

const legacyExportBaseSchema = z.object({
  format: z.literal("trivia-legacy-export"),
  version: z.literal(1),
  exportedAt: legacyDateSchema,
  answerIndexBase: z.enum(["zero-based", "one-based"]),
  users: z.array(legacyUserSchema).max(3000),
  questions: z.array(legacyQuestionSchema).max(3000),
  answers: z.array(legacyAnswerSchema).max(50_000),
  retryRequests: z.array(legacyRetryRequestSchema).max(10_000),
  sharedQuizzes: z.array(legacySharedQuizSchema).max(5_000),
}).strict();

function validateLegacyIds(data: {
  users: Array<{ id: number }>;
  questions: Array<{ id: number }>;
}, ctx: z.RefinementCtx) {
  for (const [field, records] of [["users", data.users], ["questions", data.questions]] as const) {
    const ids = new Set<number>();
    records.forEach((record, index) => {
      if (ids.has(record.id)) {
        ctx.addIssue({ code: "custom", path: [field, index, "id"], message: "מזהה כפול בקובץ הייבוא" });
      }
      ids.add(record.id);
    });
  }
}

function validateLegacyAnswerBase(data: {
  answerIndexBase: "zero-based" | "one-based";
  questions: Array<{ correctAnswer: number }>;
}, ctx: z.RefinementCtx) {
  data.questions.forEach((question, index) => {
    const validAnswer = data.answerIndexBase === "zero-based"
      ? question.correctAnswer >= 0 && question.correctAnswer <= 3
      : question.correctAnswer >= 1 && question.correctAnswer <= 4;
    if (!validAnswer) {
      ctx.addIssue({
        code: "custom",
        path: ["questions", index, "correctAnswer"],
        message: "מספר התשובה הנכונה אינו תואם לשיטת הספירה שנבחרה",
      });
    }
  });
}

export const legacyExportSchema = legacyExportBaseSchema.superRefine((data, ctx) => {
  validateLegacyIds(data, ctx);
  validateLegacyAnswerBase(data, ctx);
});
export const legacyImportSchema = legacyExportBaseSchema.extend({
  userMappings: z.array(z.object({
    legacyUserId: z.number().int().positive(),
    targetUserId: z.number().int().positive().nullable(),
  }).strict()).max(3000),
}).strict().superRefine((data, ctx) => {
  validateLegacyIds(data, ctx);
  validateLegacyAnswerBase(data, ctx);
  if (
    data.questions.length === 0
    && data.answers.length === 0
    && data.retryRequests.length === 0
    && data.sharedQuizzes.length === 0
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["questions"],
      message: "לא נמצאו בקובץ נתונים שניתן לייבא",
    });
  }
  const legacyUserIds = new Set(data.users.map((user) => user.id));
  const mappedIds = new Set<number>();
  data.userMappings.forEach((mapping, index) => {
    if (mappedIds.has(mapping.legacyUserId) || !legacyUserIds.has(mapping.legacyUserId)) {
      ctx.addIssue({ code: "custom", path: ["userMappings", index, "legacyUserId"], message: "שיוך משתמש לא תקין" });
    }
    mappedIds.add(mapping.legacyUserId);
  });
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
export type LegacyExportData = z.infer<typeof legacyExportSchema>;
export type LegacyImportData = z.infer<typeof legacyImportSchema>;
export type LegacyImportBatch = typeof legacyImportBatches.$inferSelect;