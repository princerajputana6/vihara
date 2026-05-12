import { NextResponse } from "next/server";
import { z } from "zod";
import {
  connectDb,
  findUserByEmail,
  getHotelSlug,
} from "@atithira/database";
import { verifyPassword, signAccessToken } from "@atithira/shared-utils";
import type { Role } from "@atithira/shared-types";

/**
 * In-process login. We deliberately do NOT call the auth microservice
 * from here — it doesn't need to be deployed for sign-in to work on
 * Vercel. We hit MongoDB directly, verify the password, mint a JWT, and
 * set the atithira_access cookie. Microservices that DO get deployed
 * still re-verify this same JWT via requireAuth.
 */

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fail(400, "INVALID_INPUT", "Invalid request body");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return fail(400, "INVALID_INPUT", parsed.error.message);
  }
  const { email, password } = parsed.data;

  try {
    await connectDb();
  } catch (e) {
    return fail(503, "DB_UNAVAILABLE", "Database unavailable: " + (e as Error).message);
  }

  const user = await findUserByEmail(email);
  if (!user) return fail(401, "AUTH_FAILED", "Invalid credentials");
  if (!user.doc.isActive) return fail(401, "AUTH_FAILED", "Account is disabled");

  const passwordOk = await verifyPassword(password, user.doc.password as unknown as string);
  if (!passwordOk) return fail(401, "AUTH_FAILED", "Invalid credentials");

  const userId = user.doc._id.toString();
  const hotelId = user.hotelId?.toString();
  const hotelSlug = await getHotelSlug(user.hotelId ?? null);

  let accessToken: string;
  try {
    accessToken = signAccessToken({
      sub: userId,
      role: user.role as Role,
      hotelId,
      hotelSlug,
      email: email.toLowerCase(),
    });
  } catch (e) {
    // Most commonly: JWT_SECRET not set on Vercel.
    return fail(500, "CONFIG_ERROR", "Server signing config missing: " + (e as Error).message);
  }

  // Best-effort: update lastLogin / reset lockout counter
  try {
    user.doc.lastLogin = new Date();
    if (user.kind === "staff") (user.doc.loginAttempts as number) = 0;
    await user.doc.save();
  } catch {
    /* non-fatal */
  }

  const displayName =
    user.kind === "staff"
      ? `${user.doc.personalInfo?.firstName ?? ""} ${user.doc.personalInfo?.lastName ?? ""}`.trim()
      : (user.doc as { name?: string }).name;

  const res = NextResponse.json({
    success: true,
    data: {
      accessToken,
      user: {
        id: userId,
        name: displayName,
        email: email.toLowerCase(),
        role: user.role,
        hotelId,
        hotelSlug,
      },
    },
  });
  res.cookies.set("atithira_access", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12, // 12 hours; refresh-token flow not used in the web app
  });
  return res;
}

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ success: false, error: { code, message } }, { status });
}
