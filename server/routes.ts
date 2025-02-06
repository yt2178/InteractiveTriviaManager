import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertQuestionSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  // Get questions for logged in user
  app.get("/api/questions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const questions = await storage.getQuestions(req.user.id);
    res.json(questions);
  });

  // Get single question
  app.get("/api/questions/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const question = await storage.getQuestion(parseInt(req.params.id));
    if (!question) return res.sendStatus(404);
    if (question.createdBy !== req.user.id) return res.sendStatus(403);
    res.json(question);
  });

  // Create question
  app.post("/api/questions", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const result = insertQuestionSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(result.error);
    }

    const question = await storage.createQuestion({
      ...result.data,
      createdBy: req.user.id,
    });
    res.status(201).json(question);
  });

  // Update question
  app.patch("/api/questions/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const question = await storage.getQuestion(parseInt(req.params.id));
    if (!question) return res.sendStatus(404);
    if (question.createdBy !== req.user.id) return res.sendStatus(403);

    const result = insertQuestionSchema.partial().safeParse(req.body);
    if (!result.success) {
      return res.status(400).json(result.error);
    }

    const updatedQuestion = await storage.updateQuestion(
      parseInt(req.params.id),
      result.data,
    );
    res.json(updatedQuestion);
  });

  // Delete question
  app.delete("/api/questions/:id", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    const question = await storage.getQuestion(parseInt(req.params.id));
    if (!question) return res.sendStatus(404);
    if (question.createdBy !== req.user.id) return res.sendStatus(403);

    await storage.deleteQuestion(parseInt(req.params.id));
    res.sendStatus(204);
  });

  const httpServer = createServer(app);
  return httpServer;
}
