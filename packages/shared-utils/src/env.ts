import dotenv from "dotenv";
import path from "node:path";
import fs from "node:fs";

let loaded = false;

/** Load the nearest .env walking upward from cwd until repo root or filesystem root. */
export function loadEnv(): void {
  if (loaded) return;
  let dir = process.cwd();
  for (let i = 0; i < 8; i++) {
    const candidate = path.join(dir, ".env");
    if (fs.existsSync(candidate)) {
      dotenv.config({ path: candidate });
      loaded = true;
      return;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  // No .env found — rely on process.env only
  loaded = true;
}

export function requireEnv(key: string): string {
  loadEnv();
  const v = process.env[key];
  if (!v || v.trim() === "") {
    throw new Error(`Missing required env var: ${key}`);
  }
  return v;
}

export function optionalEnv(key: string, fallback: string): string {
  loadEnv();
  const v = process.env[key];
  return v && v.trim() !== "" ? v : fallback;
}

export function envInt(key: string, fallback: number): number {
  loadEnv();
  const v = process.env[key];
  if (!v) return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}
