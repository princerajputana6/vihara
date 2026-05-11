import bcrypt from "bcryptjs";
import { envInt } from "./env.js";

export async function hashPassword(plain: string): Promise<string> {
  const rounds = envInt("BCRYPT_ROUNDS", 12);
  return bcrypt.hash(plain, rounds);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(plain, hash);
}
