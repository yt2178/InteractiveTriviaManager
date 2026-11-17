import type { NextFunction, Request, Response, Express } from "express";
import { createServer } from "http";
import { z } from "zod";
import {
  insertAnswerSchema,
  legacyImportSchema,
  insertQuestionSchema,
  insertSharedQuizSchema,
  type SafeUser,
  type User,
} from "../shared/schema";
import { setupAuth } from "./auth";
import { storage } from "./storage";

function publicUser(user: User): SafeUser {
  return {
    id: user.id,
    username: user.username,
    isAdmin: user.isAdmin,
    isSuperAdmin: user.isSuperAdmin,
  };
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  if (!req.user?.isAdmin) return res.sendStatus(403);
  next();
}

function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.isAuthenticated()) return res.sendStatus(401);
  if (!req.user?.isSuperAdmin) return res.sendStatus(403);
  next();
}

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "אירעה שגיאה בלתי צפויה";
}

export function registerRoutes(app: Express) {
  setupAuth(app);

  app.get("/api/health", (_req, res) => res.json({ ok: true }));

  app.get("/api/ready", async (_req, res) => {
    try {
      await storage.checkReadiness();
      res.json({ ok: true, database: "ready" });
    } catch {
      res.status(503).json({ ok: false, database: "unavailable" });
    }
  });

  app.post("/api/questions", requireAdmin, async (req, res) => {
    const parsed = insertQuestionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "השאלה אינה תקינה" });
    try {
      res.status(201).json(await storage.createQuestion(req.user!.id, parsed.data));
    } catch (error) {
      res.status(400).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/questions", requireAuth, async (req, res) => {
    try {
      const questions = req.user!.isSuperAdmin
        ? await storage.getAllQuestions()
        : req.user!.isAdmin
          ? await storage.getQuestions(req.user!.id)
          : await storage.getAllQuestions();
      if (req.user!.isAdmin) return res.json(questions);
      return res.json(questions.map(({ correctAnswer: _answerKey, ...question }) => question));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.delete("/api/questions/:id", requireAdmin, async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "מזהה שאלה לא תקין" });
    try {
      await storage.deleteQuestion(id, req.user!.id, req.user!.isSuperAdmin);
      res.sendStatus(204);
    } catch (error) {
      res.status(404).json({ message: errorMessage(error) });
    }
  });

  app.put("/api/questions/:id", requireAdmin, async (req, res) => {
    const id = parseId(req.params.id);
    const parsed = insertQuestionSchema.safeParse(req.body);
    if (!id) return res.status(400).json({ message: "מזהה שאלה לא תקין" });
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "השאלה אינה תקינה" });
    try {
      res.json(await storage.updateQuestion(id, parsed.data, req.user!.id, req.user!.isSuperAdmin));
    } catch (error) {
      res.status(404).json({ message: errorMessage(error) });
    }
  });

  app.post("/api/answers", requireAuth, async (req, res) => {
    const parsed = insertAnswerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "התשובה שנשלחה אינה תקינה" });
    try {
      res.status(201).json(await storage.saveAnswer(
        req.user!.id,
        parsed.data.questionId,
        parsed.data.selectedAnswer,
      ));
    } catch (error) {
      const message = errorMessage(error);
      res.status(message.includes("כבר ענית") ? 409 : 400).json({ message });
    }
  });

  app.get("/api/users/:userId/stats", requireAuth, async (req, res) => {
    const userId = parseId(req.params.userId);
    if (!userId) return res.status(400).json({ message: "מזהה משתמש לא תקין" });
    if (!req.user!.isAdmin && req.user!.id !== userId) return res.sendStatus(403);
    try {
      res.json(await storage.getUserStats(userId));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/questions/:questionId/stats", requireAdmin, async (req, res) => {
    const questionId = parseId(req.params.questionId);
    if (!questionId) return res.status(400).json({ message: "מזהה שאלה לא תקין" });
    try {
      if (!req.user!.isSuperAdmin) {
        const owned = await storage.getQuestions(req.user!.id);
        if (!owned.some((question) => question.id === questionId)) return res.sendStatus(403);
      }
      res.json(await storage.getQuestionStats(questionId));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/stats/all", requireAdmin, async (_req, res) => {
    try {
      const [users, questions, stats] = await Promise.all([
        storage.getUsers(),
        storage.getAllQuestions(),
        storage.getAllStats(),
      ]);
      res.json({
        users: users.map(publicUser),
        questions,
        userStats: stats.userStats,
        questionStats: stats.questionStats,
      });
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/users", requireSuperAdmin, async (_req, res) => {
    try {
      res.json((await storage.getUsers()).map(publicUser));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.post("/api/admin/legacy-import", requireSuperAdmin, async (req, res) => {
    const parsed = legacyImportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || "קובץ הייבוא אינו תקין",
      });
    }
    try {
      res.status(201).json(await storage.importLegacyData(parsed.data, req.user!.id));
    } catch (error) {
      const message = errorMessage(error);
      if (message === "LEGACY_IMPORT_ALREADY_APPLIED") {
        return res.status(409).json({ message: "הקובץ הזה כבר יובא. לא נוצרו נתונים כפולים." });
      }
      if (message === "LEGACY_IMPORT_USER_MAPPING_INVALID") {
        return res.status(400).json({ message: "אחד מחשבונות היעד כבר אינו קיים. יש לרענן את הרשימה ולנסות שוב." });
      }
      res.status(500).json({ message: "הייבוא נכשל ולא נשמרו שינויים." });
    }
  });

  app.patch("/api/users/:id/admin", requireSuperAdmin, async (req, res) => {
    const id = parseId(req.params.id);
    const parsed = z.object({ isAdmin: z.boolean() }).safeParse(req.body);
    if (!id || !parsed.success) return res.status(400).json({ message: "בקשת שינוי הרשאה אינה תקינה" });
    try {
      const user = await storage.updateUserAdmin(id, parsed.data.isAdmin);
      res.json(publicUser(user));
    } catch (error) {
      res.status(404).json({ message: errorMessage(error) });
    }
  });

  app.delete("/api/users/:id", requireSuperAdmin, async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "מזהה משתמש לא תקין" });
    if (id === req.user!.id) return res.status(400).json({ message: "לא ניתן למחוק את החשבון המחובר" });
    try {
      const target = await storage.getUser(id);
      if (!target) return res.sendStatus(404);
      if (target.isSuperAdmin) return res.status(403).json({ message: "לא ניתן למחוק את מנהל המערכת הראשי" });
      await storage.deleteUser(id);
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/user/answered-questions", requireAuth, async (req, res) => {
    try {
      res.json(await storage.getUserAnsweredQuestions(req.user!.id));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/user/retry-requests", requireAuth, async (req, res) => {
    try {
      res.json(await storage.getUserRetryRequests(req.user!.id));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.post("/api/retry-requests", requireAuth, async (req, res) => {
    const parsed = z.object({ questionId: z.number().int().positive() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "מזהה שאלה לא תקין" });
    try {
      await storage.createRetryRequest(req.user!.id, parsed.data.questionId);
      res.sendStatus(201);
    } catch (error) {
      res.status(400).json({ message: errorMessage(error) });
    }
  });

  app.post("/api/retry-requests/:id/approve", requireAdmin, async (req, res) => {
    const requestId = parseId(req.params.id);
    if (!requestId) return res.status(400).json({ message: "מזהה בקשה לא תקין" });
    try {
      await storage.approveRetryRequest(requestId, req.user!.id, req.user!.isSuperAdmin);
      res.sendStatus(200);
    } catch (error) {
      res.status(400).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/retry-requests", requireAdmin, async (req, res) => {
    try {
      res.json(await storage.getRetryRequests(req.user!.isSuperAdmin ? undefined : req.user!.id));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.patch("/api/user/settings", requireAuth, async (req, res) => {
    const parsed = z.object({
      username: z.string().trim().min(2).max(40).optional(),
      currentPassword: z.string().max(128).optional(),
      newPassword: z.string().max(128).optional(),
    }).transform((data) => ({
      username: data.username || undefined,
      currentPassword: data.currentPassword || undefined,
      newPassword: data.newPassword || undefined,
    }))
      .refine((data) => !!data.username || !!data.newPassword, "יש לציין מה לעדכן")
      .refine((data) => (!!data.currentPassword) === (!!data.newPassword), "יש למלא את שתי הסיסמאות")
      .refine((data) => !data.newPassword || data.newPassword.length >= 8, "הסיסמה חייבת להכיל לפחות 8 תווים")
      .safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0]?.message || "הפרטים אינם תקינים" });
    try {
      const user = await storage.updateUserSettings(
        req.user!.id,
        parsed.data.username,
        parsed.data.currentPassword,
        parsed.data.newPassword,
      );
      res.json(publicUser(user));
    } catch (error) {
      res.status(400).json({ message: errorMessage(error) });
    }
  });

  app.post("/api/shared-quizzes", requireAdmin, async (req, res) => {
    const parsed = insertSharedQuizSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "פרטי השיתוף אינם תקינים" });
    try {
      res.status(201).json(await storage.createSharedQuiz(req.user!.id, parsed.data));
    } catch (error) {
      res.status(400).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/shared-quizzes", requireAdmin, async (req, res) => {
    try {
      res.json(await storage.getAdminSharedQuizzes(req.user!.id, req.user!.isSuperAdmin));
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  app.delete("/api/shared-quizzes/:id", requireAdmin, async (req, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ message: "מזהה שיתוף לא תקין" });
    try {
      await storage.deleteSharedQuiz(id, req.user!.id, req.user!.isSuperAdmin);
      res.sendStatus(204);
    } catch (error) {
      res.status(404).json({ message: errorMessage(error) });
    }
  });

  app.get("/api/shared-quiz/:code", async (req, res) => {
    try {
      const quiz = await storage.getSharedQuiz(req.params.code);
      if (!quiz) return res.sendStatus(404);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ message: errorMessage(error) });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
