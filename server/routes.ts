import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertQuestionSchema } from "@shared/schema";

export function registerRoutes(app: Express): Server {
  setupAuth(app);

  app.post("/api/questions", async (req, res) => {
    if (!req.isAuthenticated() || !req.user.isAdmin) {
      return res.sendStatus(403);
    }

    const validatedData = insertQuestionSchema.parse(req.body);
    const question = await storage.createQuestion(req.user.id, validatedData);
    res.json(question);
  });

  app.get("/api/questions", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.sendStatus(401);
    }

    const questions = req.user.isAdmin
      ? await storage.getQuestions(req.user.id)
      : await storage.getAllQuestions();
      
    res.json(questions);
  });

  const httpServer = createServer(app);
  return httpServer;
}
