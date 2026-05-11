import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { fail } from "./response.js";
import { HttpError } from "./errors.js";
import { createLogger } from "./logger.js";
import { optionalEnv, envInt } from "./env.js";
import { verifyAccessToken } from "./jwt.js";
import type { JwtAccessPayload, Role } from "@atithira/shared-types";

declare module "express-serve-static-core" {
  interface Request {
    user?: JwtAccessPayload;
  }
}

export interface ServiceOptions {
  name: string;
  port: number;
  /** Optional db connect — when omitted, the service starts without DB. */
  connectDb?: () => Promise<unknown>;
  /** Mount routes on the app instance. */
  routes: (app: Express) => void;
}

export async function startService(opts: ServiceOptions): Promise<Express> {
  const log = createLogger(opts.name);
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());
  app.use(morgan("tiny"));

  const allowList = optionalEnv("CORS_ORIGINS", "http://localhost:3000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const rootDomain = optionalEnv("ROOT_DOMAIN", "atithira.local");
  const wildcardRe = new RegExp(
    `^https?://([a-z0-9-]+\\.)?${rootDomain.replace(/\./g, "\\.")}(:\\d+)?$`,
    "i",
  );

  app.use(
    cors({
      credentials: true,
      origin(origin, cb) {
        if (!origin) return cb(null, true);
        if (allowList.includes(origin) || wildcardRe.test(origin)) return cb(null, true);
        return cb(new Error(`CORS: origin ${origin} not allowed`));
      },
    }),
  );

  app.get("/health", (_req, res) => res.json({ status: "ok", service: opts.name }));

  opts.routes(app);

  app.use((_req, res) =>
    res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Route not found" } }),
  );

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (!(err instanceof HttpError)) log.error({ err }, "Unhandled error");
    fail(res, err);
  });

  if (opts.connectDb) await opts.connectDb();
  app.listen(opts.port, () => log.info({ port: opts.port }, `${opts.name} listening`));
  return app;
}

/** Express middleware that requires a valid JWT. Sets req.user. */
export function requireAuth(allowedRoles?: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = req.get("authorization");
      if (!auth?.startsWith("Bearer ")) {
        return res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Missing token" } });
      }
      const payload = verifyAccessToken(auth.slice(7));
      if (allowedRoles && !allowedRoles.includes(payload.role)) {
        return res.status(403).json({
          success: false,
          error: { code: "FORBIDDEN", message: "Insufficient role" },
        });
      }
      req.user = payload;
      next();
    } catch {
      return res.status(401).json({ success: false, error: { code: "UNAUTHORIZED", message: "Invalid token" } });
    }
  };
}

/** Middleware that scopes the request to the JWT's hotelId — rejects if missing. */
export function requireHotel(req: Request, res: Response, next: NextFunction) {
  if (!req.user?.hotelId) {
    return res.status(403).json({
      success: false,
      error: { code: "NO_HOTEL", message: "Request requires a hotel context" },
    });
  }
  next();
}
