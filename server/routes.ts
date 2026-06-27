import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertQuestionSchema, insertAnswerSchema, insertSharedQuizSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  app.post("/api/questions", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const validatedData = insertQuestionSchema.parse(req.body);
      const question = await storage.createQuestion(req.user.id, validatedData);
      res.json(question);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  app.get("/api/questions", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    try {
      const questions = req.user.isAdmin
        ? await storage.getQuestions(req.user.id)
        : await storage.getAllQuestions();
      res.json(questions);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.delete("/api/questions/:id", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      await storage.deleteQuestion(parseInt(req.params.id));
      res.sendStatus(204);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.put("/api/questions/:id", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const validatedData = insertQuestionSchema.parse(req.body);
      const question = await storage.updateQuestion(parseInt(req.params.id), validatedData);
      res.json(question);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  app.post("/api/answers", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    try {
      const validatedData = insertAnswerSchema.parse(req.body);
      const answer = await storage.saveAnswer(
        req.user.id,
        validatedData.questionId,
        validatedData.selectedAnswer
      );
      res.json(answer);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  app.get("/api/users/:userId/stats", async (req, res) => {
    if (!req.isAuthenticated() || (!req.user.isAdmin && req.user.id !== parseInt(req.params.userId))) {
      return res.sendStatus(403);
    }
    try {
      const stats = await storage.getUserStats(parseInt(req.params.userId));
      res.json(stats);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.get("/api/questions/:questionId/stats", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const stats = await storage.getQuestionStats(parseInt(req.params.questionId));
      res.json(stats);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.get("/api/stats/all", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const [users, questions, stats] = await Promise.all([
        storage.getUsers(),
        storage.getAllQuestions(),
        storage.getAllStats(),
      ]);
      res.json({
        users,
        questions,
        userStats: stats.userStats,
        questionStats: stats.questionStats,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.get("/api/users", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isSuperAdmin) {
      return res.sendStatus(403);
    }
    try {
      const users = await storage.getUsers();
      res.json(users);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.patch("/api/users/:id/admin", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isSuperAdmin) {
      return res.sendStatus(403);
    }
    try {
      const { isAdmin } = req.body;
      const user = await storage.updateUserAdmin(parseInt(req.params.id), isAdmin);
      res.json(user);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  app.delete("/api/users/:id", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isSuperAdmin) {
      return res.sendStatus(403);
    }
    try {
      await storage.deleteUser(parseInt(req.params.id));
      res.sendStatus(204);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.get("/api/user/answered-questions", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    try {
      const answeredQuestions = await storage.getUserAnsweredQuestions(req.user.id);
      res.json(answeredQuestions);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.post("/api/retry-requests", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    try {
      const { questionId } = req.body;
      await storage.createRetryRequest(req.user.id, questionId);
      res.sendStatus(201);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.post("/api/retry-requests/:id/approve", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      await storage.approveRetryRequest(parseInt(req.params.id));
      res.sendStatus(200);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.get("/api/retry-requests", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const requests = await storage.getRetryRequests();
      res.json(requests);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.patch("/api/user/settings", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }
    const { username, currentPassword, newPassword } = req.body;
    try {
      const user = await storage.updateUserSettings(
        req.user.id,
        username,
        currentPassword,
        newPassword
      );
      res.json(user);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  // endpoint זמני לבדיקת מנהל ראשי - מומלץ למחוק אחרי השימוש
  app.get("/api/check-super-admin", async (req, res) => {
    try {
      const users = await storage.getUsers();
      const superAdmin = users.find(u => u.isSuperAdmin);
      if (superAdmin) {
        res.json({
          exists: true,
          username: superAdmin.username,
          message: "יש מנהל ראשי במערכת"
        });
      } else {
        res.json({
          exists: false,
          totalUsers: users.length,
          message: "אין מנהל ראשי במערכת"
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  // QR Code Sharing Routes
  app.post("/api/shared-quizzes", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const validatedData = insertSharedQuizSchema.parse(req.body);
      const quiz = await storage.createSharedQuiz(req.user.id, validatedData);
      res.json(quiz);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(400).json({ message });
    }
  });

  app.get("/api/shared-quizzes", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      const quizzes = await storage.getAdminSharedQuizzes(req.user.id);
      res.json(quizzes);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  app.delete("/api/shared-quizzes/:id", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }
    try {
      await storage.deleteSharedQuiz(parseInt(req.params.id));
      res.sendStatus(204);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  // Public endpoint to get shared quiz details
  app.get("/api/shared-quiz/:code", async (req, res) => {
    try {
      const quiz = await storage.getSharedQuiz(req.params.code);
      if (!quiz) {
        return res.sendStatus(404);
      }
      res.json(quiz);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  // Make user super admin
  app.patch("/api/users/:id/super-admin", async (req, res) => {
    try {
      const allUsers = await storage.getUsers();
      const hasSuperAdmin = allUsers.some(u => u.isSuperAdmin);
      if (hasSuperAdmin) {
        return res.status(403).json({ message: "יש כבר מנהל ראשי" });
      }
      const user = await storage.updateUserSuperAdmin(parseInt(req.params.id));
      res.json(user);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "שגיאה לא צפויה";
      res.status(500).json({ message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
