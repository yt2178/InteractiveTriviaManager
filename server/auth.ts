import { timingSafeEqual } from "crypto";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { storage } from "./storage";
import { insertUserSchema, type SafeUser, type User as AppUser } from "../shared/schema";
import { comparePasswords, hashPassword } from "./password";

function createRateLimiter(maxAttempts: number, windowMs: number) {
  const attempts = new Map<string, { count: number; resetsAt: number }>();

  return (req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) => {
    const now = Date.now();
    if (attempts.size > 1000) {
      attempts.forEach((bucket, ip) => {
        if (bucket.resetsAt <= now) attempts.delete(ip);
      });
    }
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const current = attempts.get(key);
    if (!current || current.resetsAt <= now) {
      attempts.set(key, { count: 1, resetsAt: now + windowMs });
      return next();
    }
    if (current.count >= maxAttempts) {
      res.setHeader("Retry-After", Math.ceil((current.resetsAt - now) / 1000));
      return res.status(429).json({ message: "יותר מדי ניסיונות. נסה שוב מאוחר יותר." });
    }
    current.count++;
    next();
  };
}

const limitLoginAttempts = createRateLimiter(20, 15 * 60 * 1000);
const limitRegistrationAttempts = createRateLimiter(8, 60 * 60 * 1000);

declare global {
  namespace Express {
    interface User extends AppUser {}
  }
}

function publicUser(user: AppUser): SafeUser {
  return {
    id: user.id,
    username: user.username,
    isAdmin: user.isAdmin,
    isSuperAdmin: user.isSuperAdmin,
  };
}

export function setupAuth(app: Express) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET must be configured before starting the server.");
  }

  const sessionSettings: session.SessionOptions = {
    name: "trivia.sid",
    secret,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      httpOnly: true,
      secure: app.get("env") === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
  }

  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username.trim());
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false);
        }
        return done(null, user);
      } catch (error) {
        return done(error as Error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || false);
    } catch (error) {
      done(error as Error);
    }
  });

  app.get("/api/setup-status", async (_req, res, next) => {
    try {
      res.json({
        requiresAdminBootstrap: !(await storage.hasUsers()),
        bootstrapConfigured: Boolean(process.env.ADMIN_BOOTSTRAP_TOKEN),
      });
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/register", limitRegistrationAttempts, async (req, res, next) => {
    const parsed = insertUserSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || "פרטי הרשמה לא תקינים" });
    }

    try {
      const bootstrapToken = process.env.ADMIN_BOOTSTRAP_TOKEN;
      const suppliedToken = parsed.data.adminBootstrapToken || "";
      const suppliedBuffer = Buffer.from(suppliedToken);
      const expectedBuffer = Buffer.from(bootstrapToken || "");
      const bootstrapAuthorized = Boolean(bootstrapToken)
        && suppliedBuffer.length === expectedBuffer.length
        && timingSafeEqual(suppliedBuffer, expectedBuffer);
      const user = await storage.createUser({
        username: parsed.data.username,
        password: await hashPassword(parsed.data.password),
      }, bootstrapAuthorized);
      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(publicUser(user));
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message === "ADMIN_BOOTSTRAP_REQUIRED") {
        if (!process.env.ADMIN_BOOTSTRAP_TOKEN) {
          return res.status(503).json({ message: "ההרשמה הראשונית מושבתת עד להגדרת קוד מנהל ראשי מאובטח." });
        }
        return res.status(403).json({ message: "קוד מנהל ראשי שגוי." });
      }
      if (message.includes("unique") || message.includes("duplicate")) {
        return res.status(409).json({ message: "שם משתמש כבר קיים" });
      }
      return next(error);
    }
  });

  app.post("/api/login", limitLoginAttempts, passport.authenticate("local"), (req, res) => {
    res.status(200).json(publicUser(req.user as AppUser));
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(publicUser(req.user as AppUser));
  });
}