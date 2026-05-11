import { randomInt, createHash } from "node:crypto";
import { Otp } from "@atithira/database";
import { createLogger, optionalEnv } from "@atithira/shared-utils";
import { sendSms } from "./sms.js";
import { sendEmail } from "./email.js";

const log = createLogger("otp");
const TTL_MIN = 5;
const MAX_ATTEMPTS = 5;

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export type OtpPurpose =
  | "login"
  | "register"
  | "verify_phone"
  | "verify_email"
  | "password_reset"
  | "order_confirm";

export async function issueOtp(opts: {
  identifier: string;
  channel: "sms" | "email";
  purpose: OtpPurpose;
  hotelId?: string;
}): Promise<{ sent: boolean; debugCode?: string }> {
  const code = String(randomInt(100_000, 1_000_000)); // 6 digits
  const expiresAt = new Date(Date.now() + TTL_MIN * 60_000);

  await Otp.create({
    identifier: opts.identifier,
    channel: opts.channel,
    purpose: opts.purpose,
    codeHash: hashCode(code),
    expiresAt,
    hotelId: opts.hotelId ?? null,
  });

  if (opts.channel === "sms") {
    await sendSms(opts.identifier, `Your Atithira OTP is: ${code}. Valid for ${TTL_MIN} minutes.`);
  } else {
    await sendEmail({
      to: opts.identifier,
      subject: "Your Atithira verification code",
      text: `Your Atithira OTP is: ${code}\nValid for ${TTL_MIN} minutes.`,
      html: `<p>Your Atithira OTP is: <strong>${code}</strong></p><p>Valid for ${TTL_MIN} minutes.</p>`,
    });
  }

  // In dev, return the OTP so testers can see it without configuring providers
  const isDev = optionalEnv("NODE_ENV", "development") !== "production";
  log.info({ identifier: opts.identifier, purpose: opts.purpose, dev: isDev }, "OTP issued");
  return isDev ? { sent: true, debugCode: code } : { sent: true };
}

export async function verifyOtp(opts: {
  identifier: string;
  code: string;
  purpose: OtpPurpose;
}): Promise<{ ok: boolean; reason?: string }> {
  const doc = await Otp.findOne({
    identifier: opts.identifier,
    purpose: opts.purpose,
    consumedAt: null,
  })
    .sort({ createdAt: -1 })
    .exec();

  if (!doc) return { ok: false, reason: "OTP not found or expired" };
  if (doc.attempts >= MAX_ATTEMPTS) return { ok: false, reason: "Too many attempts" };
  if (doc.expiresAt.getTime() < Date.now()) return { ok: false, reason: "OTP expired" };

  if (hashCode(opts.code) !== doc.codeHash) {
    doc.attempts += 1;
    await doc.save();
    return { ok: false, reason: "Invalid code" };
  }

  doc.consumedAt = new Date();
  await doc.save();
  return { ok: true };
}
