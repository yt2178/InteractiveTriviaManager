import express, { type Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use((req, res, next) => {
  res.locals.requestId = randomUUID();
  res.setHeader("X-Request-ID", res.locals.requestId);
  next();
});
app.use("/api/admin/legacy-import", express.json({ limit: "10mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (req.path.startsWith("/api")) {
      log(JSON.stringify({
        requestId: res.locals.requestId,
        method: req.method,
        route: req.route ? String(req.route.path) : "unmatched",
        status: res.statusCode,
        durationMs: duration,
      }));
    }
  });

  next();
});

(async () => {
  const server = registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = Number(err.status || err.statusCode) || 500;
    if (status >= 500) {
      console.error(JSON.stringify({
        level: "error",
        event: "request_failed",
        requestId: res.locals.requestId,
        status,
        errorType: err instanceof Error ? err.name : "unknown",
      }));
    }
    const message = status === 413
      ? "הבקשה גדולה מדי"
      : status < 500
        ? "הבקשה אינה תקינה"
      : "אירעה שגיאה פנימית בשרת";
    res.status(status).json({ message });
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else if (app.get("env") !== "test") {
    serveStatic(app);
  }

  const PORT = Number(process.env.PORT || 5000);
  server.listen(PORT, "0.0.0.0", () => {
    log(`serving on port ${PORT}`);
  });
})();
