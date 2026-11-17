import { createHash, randomBytes } from "crypto";
import { and, asc, desc, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";
import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import {
  answers,
  legacyImportBatches,
  questions,
  retryRequests,
  sharedQuizzes,
  users,
  type Answer,
  type InsertQuestion,
  type InsertSharedQuiz,
  type Question,
  type RetryRequest,
  type SharedQuiz,
  type User,
  type LegacyImportData,
} from "../shared/schema";
import { db, pool } from "./db";
import { comparePasswords, hashPassword } from "./password";

const PostgresSessionStore = connectPgSimple(session);
const sessionStore = new PostgresSessionStore({
  pool,
  tableName: "user_sessions",
});

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

export interface IStorage {
  checkReadiness(): Promise<void>;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: { username: string; password: string }, adminBootstrapAuthorized?: boolean): Promise<User>;
  hasUsers(): Promise<boolean>;
  getUsers(): Promise<User[]>;
  updateUserAdmin(id: number, isAdmin: boolean): Promise<User>;
  deleteUser(id: number): Promise<void>;
  updateUserSettings(id: number, username?: string, currentPassword?: string, newPassword?: string): Promise<User>;

  createQuestion(adminId: number, question: InsertQuestion): Promise<Question>;
  getQuestions(adminId: number): Promise<Question[]>;
  getAllQuestions(): Promise<Question[]>;
  deleteQuestion(id: number, adminId: number, isSuperAdmin: boolean): Promise<void>;
  updateQuestion(id: number, data: InsertQuestion, adminId: number, isSuperAdmin: boolean): Promise<Question>;

  saveAnswer(userId: number, questionId: number, selectedAnswer: number): Promise<Answer & { correctAnswer: number }>;
  getUserAnswers(userId: number): Promise<Answer[]>;
  getQuestionStats(questionId: number): Promise<{ totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }>;
  getUserStats(userId: number): Promise<{ totalAnswers: number; correctAnswers: number; incorrectAnswers: number }>;
  getUserAnsweredQuestions(userId: number): Promise<number[]>;
  createRetryRequest(userId: number, questionId: number): Promise<void>;
  approveRetryRequest(requestId: number, adminId: number, isSuperAdmin: boolean): Promise<void>;
  getRetryRequests(adminId?: number): Promise<RetryRequest[]>;
  getUserRetryRequests(userId: number): Promise<RetryRequest[]>;
  getAllStats(): Promise<{
    userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }>;
    questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }>;
  }>;

  createSharedQuiz(adminId: number, data: InsertSharedQuiz): Promise<SharedQuiz>;
  getSharedQuiz(code: string): Promise<SharedQuiz | undefined>;
  getAdminSharedQuizzes(adminId: number, isSuperAdmin: boolean): Promise<SharedQuiz[]>;
  deleteSharedQuiz(id: number, adminId: number, isSuperAdmin: boolean): Promise<void>;
  importLegacyData(
    data: LegacyImportData,
    importedBy: number,
  ): Promise<{
    mappedUsers: number;
    questions: number;
    answers: number;
    retryRequests: number;
    sharedQuizzes: number;
    skippedAnswers: number;
    skippedRetryRequests: number;
  }>;

  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore = sessionStore;

  async checkReadiness(): Promise<void> {
    await db.execute(sql`SELECT 1`);
  }

  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const normalized = username.trim();
    const [user] = await db.select().from(users).where(eq(users.username, normalized)).limit(1);
    return user;
  }

  async createUser(input: { username: string; password: string }, adminBootstrapAuthorized = false): Promise<User> {
    return db.transaction(async (tx) => {
      // Serialize first-account setup so simultaneous signups cannot create two initial admins.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(741932)`);
      const [firstUser] = await tx.select({ id: users.id }).from(users).limit(1);
      if (!firstUser && !adminBootstrapAuthorized) {
        throw new Error("ADMIN_BOOTSTRAP_REQUIRED");
      }
      const [created] = await tx.insert(users).values({
        username: input.username.trim(),
        password: input.password,
        isAdmin: !firstUser,
        isSuperAdmin: !firstUser,
      }).returning();
      return created;
    });
  }

  async getUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(asc(users.id));
  }

  async hasUsers(): Promise<boolean> {
    const [user] = await db.select({ id: users.id }).from(users).limit(1);
    return Boolean(user);
  }

  async updateUserAdmin(id: number, isAdmin: boolean): Promise<User> {
    const existing = await this.getUser(id);
    if (!existing) throw new Error("משתמש לא נמצא");
    const [user] = await db.update(users)
      .set({ isAdmin: isAdmin || existing.isSuperAdmin })
      .where(eq(users.id, id))
      .returning();
    if (!user) throw new Error("משתמש לא נמצא");
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async updateUserSettings(
    id: number,
    username?: string,
    currentPassword?: string,
    newPassword?: string,
  ): Promise<User> {
    const existing = await this.getUser(id);
    if (!existing) throw new Error("משתמש לא נמצא");

    const updates: Partial<typeof users.$inferInsert> = {};
    if (username?.trim() && username.trim() !== existing.username) {
      const duplicate = await this.getUserByUsername(username);
      if (duplicate) throw new Error("שם המשתמש כבר תפוס");
      updates.username = username.trim();
    }
    if (currentPassword || newPassword) {
      if (!currentPassword || !newPassword) throw new Error("יש למלא סיסמה נוכחית וסיסמה חדשה");
      if (!(await comparePasswords(currentPassword, existing.password))) {
        throw new Error("סיסמה נוכחית שגויה");
      }
      updates.password = await hashPassword(newPassword);
    }
    if (Object.keys(updates).length === 0) return existing;

    const [updated] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    if (!updated) throw new Error("משתמש לא נמצא");
    return updated;
  }

  async createQuestion(adminId: number, input: InsertQuestion): Promise<Question> {
    const [question] = await db.insert(questions).values({
      ...input,
      adminId,
      imageUrl: input.imageUrl || null,
    }).returning();
    return question;
  }

  async getQuestions(adminId: number): Promise<Question[]> {
    return db.select().from(questions).where(eq(questions.adminId, adminId)).orderBy(asc(questions.id));
  }

  async getAllQuestions(): Promise<Question[]> {
    return db.select().from(questions).orderBy(asc(questions.id));
  }

  private async assertQuestionAccess(id: number, adminId: number, isSuperAdmin: boolean) {
    const [question] = await db.select().from(questions).where(eq(questions.id, id)).limit(1);
    if (!question) throw new Error("שאלה לא נמצאה");
    if (!isSuperAdmin && question.adminId !== adminId) throw new Error("אין הרשאה לשאלה זו");
    return question;
  }

  async deleteQuestion(id: number, adminId: number, isSuperAdmin: boolean): Promise<void> {
    await this.assertQuestionAccess(id, adminId, isSuperAdmin);
    await db.delete(questions).where(eq(questions.id, id));
  }

  async updateQuestion(
    id: number,
    input: InsertQuestion,
    adminId: number,
    isSuperAdmin: boolean,
  ): Promise<Question> {
    await this.assertQuestionAccess(id, adminId, isSuperAdmin);
    const [updated] = await db.update(questions).set({
      ...input,
      imageUrl: input.imageUrl || null,
    }).where(eq(questions.id, id)).returning();
    if (!updated) throw new Error("שאלה לא נמצאה");
    return updated;
  }

  async saveAnswer(
    userId: number,
    questionId: number,
    selectedAnswer: number,
  ): Promise<Answer & { correctAnswer: number }> {
    return db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:${questionId}`}))`);
      const [question] = await tx.select().from(questions).where(eq(questions.id, questionId)).limit(1);
      if (!question) throw new Error("השאלה לא נמצאה");
      if (selectedAnswer < 0 || selectedAnswer >= question.options.length) {
        throw new Error("התשובה שנבחרה אינה תקינה");
      }

      const [previousAnswer] = await tx.select({ id: answers.id })
        .from(answers)
        .where(and(eq(answers.userId, userId), eq(answers.questionId, questionId)))
        .limit(1);

      if (previousAnswer) {
        const [approvedRetry] = await tx.select({ id: retryRequests.id })
          .from(retryRequests)
          .where(and(
            eq(retryRequests.userId, userId),
            eq(retryRequests.questionId, questionId),
            eq(retryRequests.status, "approved"),
          ))
          .orderBy(desc(retryRequests.id))
          .limit(1);
        if (!approvedRetry) throw new Error("כבר ענית על השאלה. יש לבקש אישור לניסיון נוסף.");
        await tx.update(retryRequests)
          .set({ status: "used" })
          .where(eq(retryRequests.id, approvedRetry.id));
      }

      const [answer] = await tx.insert(answers).values({
        userId,
        questionId,
        selectedAnswer,
        isCorrect: selectedAnswer === question.correctAnswer - 1,
      }).returning();
      return { ...answer, correctAnswer: question.correctAnswer };
    });
  }

  async getUserAnswers(userId: number): Promise<Answer[]> {
    return db.select().from(answers).where(eq(answers.userId, userId)).orderBy(asc(answers.answeredAt));
  }

  async getQuestionStats(questionId: number) {
    const rows = await db.select().from(answers).where(eq(answers.questionId, questionId));
    return rows.reduce((stats, answer) => {
      stats.totalAnswers++;
      if (answer.isCorrect) stats.correctAnswers++;
      stats.answerDistribution[answer.selectedAnswer] = (stats.answerDistribution[answer.selectedAnswer] || 0) + 1;
      return stats;
    }, { totalAnswers: 0, correctAnswers: 0, answerDistribution: {} as Record<number, number> });
  }

  async getUserStats(userId: number) {
    const rows = await db.select({ isCorrect: answers.isCorrect }).from(answers).where(eq(answers.userId, userId));
    const correctAnswers = rows.filter((answer) => answer.isCorrect).length;
    return {
      totalAnswers: rows.length,
      correctAnswers,
      incorrectAnswers: rows.length - correctAnswers,
    };
  }

  async getUserAnsweredQuestions(userId: number): Promise<number[]> {
    const rows = await db.selectDistinct({ questionId: answers.questionId })
      .from(answers)
      .where(eq(answers.userId, userId));
    return rows.map((row) => row.questionId);
  }

  async createRetryRequest(userId: number, questionId: number): Promise<void> {
    const [priorAnswer] = await db.select({ id: answers.id })
      .from(answers)
      .where(and(eq(answers.userId, userId), eq(answers.questionId, questionId)))
      .limit(1);
    if (!priorAnswer) throw new Error("אפשר לבקש ניסיון נוסף רק לאחר מענה");

    const [openRequest] = await db.select({ id: retryRequests.id })
      .from(retryRequests)
      .where(and(
        eq(retryRequests.userId, userId),
        eq(retryRequests.questionId, questionId),
        inArray(retryRequests.status, ["pending", "approved"]),
      ))
      .limit(1);
    if (openRequest) throw new Error("כבר קיימת בקשה פתוחה לשאלה זו");

    await db.insert(retryRequests).values({ userId, questionId, status: "pending" });
  }

  async approveRetryRequest(requestId: number, adminId: number, isSuperAdmin: boolean): Promise<void> {
    const [request] = await db.select({
      id: retryRequests.id,
      status: retryRequests.status,
      questionOwner: questions.adminId,
    })
      .from(retryRequests)
      .innerJoin(questions, eq(retryRequests.questionId, questions.id))
      .where(eq(retryRequests.id, requestId))
      .limit(1);
    if (!request) throw new Error("הבקשה לא נמצאה");
    if (!isSuperAdmin && request.questionOwner !== adminId) throw new Error("אין הרשאה לבקשה זו");
    if (request.status !== "pending") throw new Error("הבקשה כבר טופלה");

    await db.update(retryRequests)
      .set({ status: "approved" })
      .where(eq(retryRequests.id, requestId));
  }

  async getRetryRequests(adminId?: number): Promise<RetryRequest[]> {
    const rows = await db.select({
      id: retryRequests.id,
      userId: retryRequests.userId,
      questionId: retryRequests.questionId,
      status: retryRequests.status,
      createdAt: retryRequests.createdAt,
    })
      .from(retryRequests)
      .innerJoin(questions, eq(retryRequests.questionId, questions.id))
      .where(adminId === undefined ? undefined : eq(questions.adminId, adminId))
      .orderBy(desc(retryRequests.createdAt));
    return rows;
  }

  async getUserRetryRequests(userId: number): Promise<RetryRequest[]> {
    return db.select().from(retryRequests)
      .where(eq(retryRequests.userId, userId))
      .orderBy(desc(retryRequests.createdAt));
  }

  async getAllStats() {
    const allAnswers = await db.select().from(answers);
    const allUsers = await db.select({ id: users.id }).from(users);
    const allQuestions = await db.select({ id: questions.id }).from(questions);
    const userStats: Record<number, { totalAnswers: number; correctAnswers: number; incorrectAnswers: number }> = {};
    const questionStats: Record<number, { totalAnswers: number; correctAnswers: number; answerDistribution: Record<number, number> }> = {};

    for (const user of allUsers) userStats[user.id] = { totalAnswers: 0, correctAnswers: 0, incorrectAnswers: 0 };
    for (const question of allQuestions) questionStats[question.id] = { totalAnswers: 0, correctAnswers: 0, answerDistribution: {} };

    for (const answer of allAnswers) {
      const userStat = userStats[answer.userId];
      const questionStat = questionStats[answer.questionId];
      if (!userStat || !questionStat) continue;
      userStat.totalAnswers++;
      if (answer.isCorrect) userStat.correctAnswers++;
      else userStat.incorrectAnswers++;
      questionStat.totalAnswers++;
      if (answer.isCorrect) questionStat.correctAnswers++;
      questionStat.answerDistribution[answer.selectedAnswer] =
        (questionStat.answerDistribution[answer.selectedAnswer] || 0) + 1;
    }
    return { userStats, questionStats };
  }

  async importLegacyData(data: LegacyImportData, importedBy: number) {
    const { userMappings, ...exportData } = data;
    const fingerprint = createHash("sha256")
      .update(stableStringify(exportData))
      .digest("hex");

    return db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${fingerprint}))`);
      const [alreadyImported] = await tx.select({ id: legacyImportBatches.id })
        .from(legacyImportBatches)
        .where(eq(legacyImportBatches.fingerprint, fingerprint))
        .limit(1);
      if (alreadyImported) throw new Error("LEGACY_IMPORT_ALREADY_APPLIED");

      const targetUserIds = Array.from(new Set(
        userMappings.flatMap((mapping) => mapping.targetUserId === null ? [] : [mapping.targetUserId]),
      ));
      const existingUsers = targetUserIds.length
        ? await tx.select({ id: users.id }).from(users).where(inArray(users.id, targetUserIds))
        : [];
      const existingUserIds = new Set(existingUsers.map((user) => user.id));
      if (targetUserIds.some((id) => !existingUserIds.has(id))) {
        throw new Error("LEGACY_IMPORT_USER_MAPPING_INVALID");
      }

      const userMap = new Map(
        userMappings.flatMap((mapping) => mapping.targetUserId === null
          ? []
          : [[mapping.legacyUserId, mapping.targetUserId] as const]),
      );
      const questionMap = new Map<number, number>();
      const legacyQuestions = new Map(data.questions.map((question) => [question.id, question]));
      for (const legacyQuestion of data.questions) {
        const correctAnswer = data.answerIndexBase === "zero-based"
          ? legacyQuestion.correctAnswer + 1
          : legacyQuestion.correctAnswer;
        const [created] = await tx.insert(questions).values({
          adminId: importedBy,
          question: legacyQuestion.question,
          imageUrl: legacyQuestion.imageUrl || null,
          options: legacyQuestion.options,
          correctAnswer,
        }).returning({ id: questions.id });
        questionMap.set(legacyQuestion.id, created.id);
      }

      let skippedAnswers = 0;
      const answerRows = data.answers.flatMap((legacyAnswer) => {
        const userId = userMap.get(legacyAnswer.userId);
        const questionId = questionMap.get(legacyAnswer.questionId);
        if (userId === undefined || questionId === undefined) {
          skippedAnswers++;
          return [];
        }
        const importedQuestion = legacyQuestions.get(legacyAnswer.questionId);
        if (!importedQuestion) {
          skippedAnswers++;
          return [];
        }
        const correctAnswer = data.answerIndexBase === "zero-based"
          ? importedQuestion.correctAnswer
          : importedQuestion.correctAnswer - 1;
        return [{
          userId,
          questionId,
          selectedAnswer: legacyAnswer.selectedAnswer,
          isCorrect: legacyAnswer.selectedAnswer === correctAnswer,
          answeredAt: new Date(legacyAnswer.answeredAt),
        }];
      });
      const answeredUserQuestions = new Set(answerRows.map((answer) => `${answer.userId}:${answer.questionId}`));
      for (let offset = 0; offset < answerRows.length; offset += 500) {
        await tx.insert(answers).values(answerRows.slice(offset, offset + 500));
      }

      let skippedRetryRequests = 0;
      const openRetryKeys = new Set<string>();
      const retryRows = data.retryRequests.flatMap((legacyRequest) => {
        const userId = userMap.get(legacyRequest.userId);
        const questionId = questionMap.get(legacyRequest.questionId);
        if (userId === undefined || questionId === undefined) {
          skippedRetryRequests++;
          return [];
        }
        const key = `${userId}:${questionId}`;
        if (!answeredUserQuestions.has(key)) {
          skippedRetryRequests++;
          return [];
        }
        if (["pending", "approved"].includes(legacyRequest.status)) {
          if (openRetryKeys.has(key)) {
            skippedRetryRequests++;
            return [];
          }
          openRetryKeys.add(key);
        }
        return [{
          userId,
          questionId,
          status: legacyRequest.status,
          createdAt: new Date(legacyRequest.createdAt),
        }];
      });
      for (let offset = 0; offset < retryRows.length; offset += 500) {
        await tx.insert(retryRequests).values(retryRows.slice(offset, offset + 500));
      }

      const sharedQuizRows = data.sharedQuizzes.map((quiz) => ({
        code: randomBytes(8).toString("hex").toUpperCase(),
        adminId: importedBy,
        title: quiz.title,
        description: quiz.description || null,
        createdAt: new Date(quiz.createdAt),
        expiresAt: quiz.expiresAt ? new Date(quiz.expiresAt) : null,
      }));
      for (let offset = 0; offset < sharedQuizRows.length; offset += 500) {
        await tx.insert(sharedQuizzes).values(sharedQuizRows.slice(offset, offset + 500));
      }

      await tx.insert(legacyImportBatches).values({ fingerprint, importedBy });
      return {
        mappedUsers: userMap.size,
        questions: questionMap.size,
        answers: answerRows.length,
        retryRequests: retryRows.length,
        sharedQuizzes: sharedQuizRows.length,
        skippedAnswers,
        skippedRetryRequests,
      };
    });
  }

  async createSharedQuiz(adminId: number, input: InsertSharedQuiz): Promise<SharedQuiz> {
    const code = randomBytes(4).toString("hex").toUpperCase();
    const [quiz] = await db.insert(sharedQuizzes).values({
      ...input,
      adminId,
      code,
    }).returning();
    return quiz;
  }

  async getSharedQuiz(code: string): Promise<SharedQuiz | undefined> {
    const [quiz] = await db.select().from(sharedQuizzes)
      .where(and(
        eq(sharedQuizzes.code, code),
        or(isNull(sharedQuizzes.expiresAt), gt(sharedQuizzes.expiresAt, new Date())),
      ))
      .limit(1);
    return quiz;
  }

  async getAdminSharedQuizzes(adminId: number, isSuperAdmin: boolean): Promise<SharedQuiz[]> {
    if (isSuperAdmin) return db.select().from(sharedQuizzes).orderBy(desc(sharedQuizzes.createdAt));
    return db.select().from(sharedQuizzes)
      .where(eq(sharedQuizzes.adminId, adminId))
      .orderBy(desc(sharedQuizzes.createdAt));
  }

  async deleteSharedQuiz(id: number, adminId: number, isSuperAdmin: boolean): Promise<void> {
    const [quiz] = await db.select().from(sharedQuizzes).where(eq(sharedQuizzes.id, id)).limit(1);
    if (!quiz) throw new Error("החידון המשותף לא נמצא");
    if (!isSuperAdmin && quiz.adminId !== adminId) throw new Error("אין הרשאה לחידון זה");
    await db.delete(sharedQuizzes).where(eq(sharedQuizzes.id, id));
  }
}

export const storage: IStorage = new DatabaseStorage();
