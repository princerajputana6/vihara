import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { connectDb } from "@atithira/database";
import { createLogger, envInt, optionalEnv, fail, HttpError } from "@atithira/shared-utils";
import { authRouter } from "./routes/auth.js";
import { tenantsRouter } from "./routes/tenants.js";

const log = createLogger("auth-service");
const app = express();

app.use(helmet());
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(morgan("tiny"));

// CORS — allow listed origins + wildcard subdomains of ROOT_DOMAIN
const allowList = optionalEnv("CORS_ORIGINS", "http://localhost:3000")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const rootDomain = optionalEnv("ROOT_DOMAIN", "atithira.local");
app.use(
  cors({
    credentials: true,
    origin(origin, cb) {
      if (!origin) return cb(null, true);
      const isWildcardMatch = new RegExp(`^https?://([a-z0-9-]+\\.)?${rootDomain.replace(/\./g, "\\.")}(:\\d+)?$`, "i").test(
        origin,
      );
      if (allowList.includes(origin) || isWildcardMatch) return cb(null, true);
      return cb(new Error(`CORS: origin ${origin} not allowed`));
    },
  }),
);

// Rate limit auth endpoints
app.use(
  "/api/auth/login",
  rateLimit({ windowMs: 60_000, max: 10, standardHeaders: true, legacyHeaders: false }),
);
app.use(
  "/api/auth/otp",
  rateLimit({ windowMs: 60_000, max: 5, standardHeaders: true, legacyHeaders: false }),
);

// Health
app.get("/health", (_req, res) => res.json({ status: "ok", service: "auth-service" }));

// Routes
app.use("/api/auth", authRouter);
app.use("/api/tenants", tenantsRouter);

// 404
app.use((_req, res) => res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Route not found" } }));

// Error handler
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (!(err instanceof HttpError)) log.error({ err }, "Unhandled error");
    fail(res, err);
  },
);

const port = envInt("AUTH_SERVICE_PORT", 4001);

(async () => {
  try {
    await connectDb();
    app.listen(port, () => log.info({ port }, "auth-service listening"));
  } catch (err) {
    log.error({ err }, "Failed to start auth-service");
    process.exit(1);
  }
})();
