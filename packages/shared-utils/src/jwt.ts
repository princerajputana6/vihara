import jwt, { type SignOptions, type JwtPayload } from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import { requireEnv, optionalEnv } from "./env.js";
import type { JwtAccessPayload, JwtRefreshPayload, Role } from "@atithira/shared-types";

export function signAccessToken(payload: Omit<JwtAccessPayload, "iat" | "exp">): string {
  const secret = requireEnv("JWT_SECRET");
  const expiresIn = optionalEnv("JWT_EXPIRES_IN", "15m");
  return jwt.sign(payload, secret, { expiresIn } as SignOptions);
}

export function signRefreshToken(input: {
  sub: string;
  role: Role;
  hotelId?: string;
}): { token: string; tokenId: string } {
  const secret = requireEnv("JWT_REFRESH_SECRET");
  const expiresIn = optionalEnv("JWT_REFRESH_EXPIRES_IN", "7d");
  const tokenId = randomBytes(16).toString("hex");
  const payload: Omit<JwtRefreshPayload, "iat" | "exp"> = { ...input, tokenId };
  const token = jwt.sign(payload, secret, { expiresIn } as SignOptions);
  return { token, tokenId };
}

export function verifyAccessToken(token: string): JwtAccessPayload {
  const secret = requireEnv("JWT_SECRET");
  return jwt.verify(token, secret) as JwtAccessPayload & JwtPayload;
}

export function verifyRefreshToken(token: string): JwtRefreshPayload {
  const secret = requireEnv("JWT_REFRESH_SECRET");
  return jwt.verify(token, secret) as JwtRefreshPayload & JwtPayload;
}
