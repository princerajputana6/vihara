import mongoose from "mongoose";
import { requireEnv, createLogger } from "@atithira/shared-utils";

const log = createLogger("db");
let connecting: Promise<typeof mongoose> | null = null;

export async function connectDb(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (connecting) return connecting;
  const uri = requireEnv("MONGODB_URI");
  connecting = mongoose
    .connect(uri, {
      maxPoolSize: 20,
      serverSelectionTimeoutMS: 15_000,
    })
    .then((m) => {
      log.info({ host: m.connection.host, db: m.connection.name }, "MongoDB connected");
      return m;
    })
    .catch((err) => {
      connecting = null;
      log.error({ err }, "MongoDB connection failed");
      throw err;
    });
  return connecting;
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    log.info("MongoDB disconnected");
  }
}
