import { Router } from "express";
import { z } from "zod";
import {
  asyncHandler,
  ok,
  BadRequest,
  Unauthorized,
  Conflict,
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  optionalEnv,
} from "@atithira/shared-utils";
import {
  findUserByEmail,
  getHotelSlug,
  RefreshToken,
  SuperAdmin,
  Admin,
  Staff,
  Hotel,
} from "@atithira/database";
import type { Role } from "@atithira/shared-types";
import { issueOtp, verifyOtp } from "../lib/otp.js";

export const authRouter = Router();

// ---------- Login ----------
const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const { email, password } = parsed.data;

    const user = await findUserByEmail(email);
    if (!user) throw Unauthorized("Invalid credentials");

    if (!user.doc.isActive) throw Unauthorized("Account is disabled");

    const passwordOk = await verifyPassword(password, user.doc.password as unknown as string);
    if (!passwordOk) {
      // Increment lockout counter (best-effort)
      try {
        if (user.kind === "staff") {
          (user.doc.loginAttempts as number) = (user.doc.loginAttempts ?? 0) + 1;
          await user.doc.save();
        }
      } catch {
        /* ignore */
      }
      throw Unauthorized("Invalid credentials");
    }

    const hotelId = user.hotelId?.toString();
    const hotelSlug = await getHotelSlug(user.hotelId);
    const userId = user.doc._id.toString();

    const accessToken = signAccessToken({
      sub: userId,
      role: user.role as Role,
      hotelId,
      hotelSlug,
      email,
    });
    const { token: refreshToken, tokenId } = signRefreshToken({
      sub: userId,
      role: user.role as Role,
      hotelId,
    });

    await RefreshToken.create({
      tokenId,
      userId: user.doc._id,
      userType:
        user.kind === "superadmin" ? "SuperAdmin" : user.kind === "admin" ? "Admin" : "Staff",
      role: user.role,
      hotelId: user.hotelId ?? null,
      userAgent: req.get("user-agent"),
      ip: req.ip,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    user.doc.lastLogin = new Date();
    if (user.kind === "staff") (user.doc.loginAttempts as number) = 0;
    await user.doc.save();

    setRefreshCookie(res, refreshToken);
    return ok(res, {
      accessToken,
      user: {
        id: userId,
        name:
          user.kind === "staff"
            ? `${user.doc.personalInfo?.firstName ?? ""} ${user.doc.personalInfo?.lastName ?? ""}`.trim()
            : (user.doc as { name?: string }).name,
        email,
        role: user.role,
        hotelId,
        hotelSlug,
      },
    });
  }),
);

// ---------- Refresh ----------
authRouter.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const token = (req.cookies?.refresh_token as string | undefined) ?? req.body?.refreshToken;
    if (!token) throw Unauthorized("Missing refresh token");

    const payload = verifyRefreshToken(token);
    const stored = await RefreshToken.findOne({ tokenId: payload.tokenId }).exec();
    if (!stored || stored.revokedAt) throw Unauthorized("Refresh token revoked");

    const hotelSlug = await getHotelSlug(payload.hotelId ?? null);
    const accessToken = signAccessToken({
      sub: payload.sub,
      role: payload.role,
      hotelId: payload.hotelId,
      hotelSlug,
    });
    return ok(res, { accessToken });
  }),
);

// ---------- Logout ----------
authRouter.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = (req.cookies?.refresh_token as string | undefined) ?? req.body?.refreshToken;
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        await RefreshToken.updateOne({ tokenId: payload.tokenId }, { revokedAt: new Date() }).exec();
      } catch {
        /* ignore invalid token on logout */
      }
    }
    clearRefreshCookie(res);
    return ok(res, { loggedOut: true });
  }),
);

// ---------- Register hotel admin (used during tenant onboarding by superadmin) ----------
const registerAdminSchema = z.object({
  hotelId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
});

authRouter.post(
  "/register-admin",
  asyncHandler(async (req, res) => {
    const parsed = registerAdminSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const { hotelId, name, email, phone, password } = parsed.data;

    const hotel = await Hotel.findById(hotelId).exec();
    if (!hotel) throw BadRequest("Hotel not found");

    const dup = await Admin.findOne({ email: email.toLowerCase() }).exec();
    if (dup) throw Conflict("An admin with this email already exists");

    const admin = await Admin.create({
      name,
      email: email.toLowerCase(),
      phone,
      password: await hashPassword(password),
      role: "admin",
      managedHotels: [hotel._id],
      isActive: true,
      emailVerified: false,
    });
    return ok(res, { id: admin._id.toString(), email: admin.email }, 201);
  }),
);

// ---------- Register staff (admin invites a staff member) ----------
const registerStaffSchema = z.object({
  hotelId: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.enum(["manager", "kitchen_manager", "serviceboy", "inventory_staff", "housekeeping"]),
});

authRouter.post(
  "/register-staff",
  asyncHandler(async (req, res) => {
    const parsed = registerStaffSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const data = parsed.data;

    const dup = await Staff.findOne({ "personalInfo.email": data.email.toLowerCase() }).exec();
    if (dup) throw Conflict("A staff member with this email already exists");

    const staff = await Staff.create({
      personalInfo: {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email.toLowerCase(),
        phone: data.phone,
      },
      password: await hashPassword(data.password),
      role: data.role,
      assignedHotel: data.hotelId,
      isActive: true,
    });
    return ok(res, { id: staff._id.toString(), email: data.email }, 201);
  }),
);

// ---------- /me — current user from access token ----------
authRouter.get(
  "/me",
  asyncHandler(async (req, res) => {
    const auth = req.get("authorization");
    if (!auth?.startsWith("Bearer ")) throw Unauthorized();
    const { verifyAccessToken } = await import("@atithira/shared-utils");
    const payload = verifyAccessToken(auth.slice(7));

    let userDoc: unknown = null;
    if (payload.role === "superadmin") {
      userDoc = await SuperAdmin.findById(payload.sub).lean().exec();
    } else if (payload.role === "admin") {
      userDoc = await Admin.findById(payload.sub).lean().exec();
    } else {
      userDoc = await Staff.findById(payload.sub).lean().exec();
    }
    if (!userDoc) throw Unauthorized("User no longer exists");
    return ok(res, { user: userDoc, payload });
  }),
);

// ---------- OTP — send & verify ----------
const sendOtpSchema = z.object({
  identifier: z.string().min(1),
  channel: z.enum(["sms", "email"]),
  purpose: z.enum(["login", "register", "verify_phone", "verify_email", "password_reset", "order_confirm"]),
  hotelId: z.string().optional(),
});
authRouter.post(
  "/otp/send",
  asyncHandler(async (req, res) => {
    const parsed = sendOtpSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const result = await issueOtp(parsed.data);
    return ok(res, result);
  }),
);

const verifyOtpSchema = z.object({
  identifier: z.string().min(1),
  code: z.string().length(6),
  purpose: z.enum(["login", "register", "verify_phone", "verify_email", "password_reset", "order_confirm"]),
});
authRouter.post(
  "/otp/verify",
  asyncHandler(async (req, res) => {
    const parsed = verifyOtpSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const result = await verifyOtp(parsed.data);
    if (!result.ok) throw BadRequest(result.reason ?? "OTP verification failed");
    return ok(res, { verified: true });
  }),
);

// ---------- Password reset ----------
const forgotSchema = z.object({ email: z.string().email() });
authRouter.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const parsed = forgotSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input");
    // Always succeed to prevent enumeration
    const user = await findUserByEmail(parsed.data.email);
    if (user) {
      await issueOtp({
        identifier: parsed.data.email.toLowerCase(),
        channel: "email",
        purpose: "password_reset",
      });
    }
    return ok(res, { sent: true });
  }),
);

const resetSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  newPassword: z.string().min(8),
});
authRouter.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const parsed = resetSchema.safeParse(req.body);
    if (!parsed.success) throw BadRequest("Invalid input", parsed.error.flatten());
    const otpRes = await verifyOtp({
      identifier: parsed.data.email.toLowerCase(),
      code: parsed.data.code,
      purpose: "password_reset",
    });
    if (!otpRes.ok) throw BadRequest(otpRes.reason ?? "OTP invalid");

    const user = await findUserByEmail(parsed.data.email);
    if (!user) throw BadRequest("User not found");

    user.doc.password = (await hashPassword(parsed.data.newPassword)) as never;
    await user.doc.save();
    return ok(res, { reset: true });
  }),
);

// ---------- Cookie helpers ----------
function setRefreshCookie(res: import("express").Response, token: string) {
  const isProd = optionalEnv("NODE_ENV", "development") === "production";
  res.cookie("refresh_token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });
}

function clearRefreshCookie(res: import("express").Response) {
  res.clearCookie("refresh_token", { path: "/" });
}
