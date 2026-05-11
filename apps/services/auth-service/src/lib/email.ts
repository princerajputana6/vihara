import nodemailer, { type Transporter } from "nodemailer";
import { createLogger, optionalEnv, envInt } from "@atithira/shared-utils";

const log = createLogger("email");
let transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (transporter) return transporter;
  const host = optionalEnv("SMTP_HOST", "");
  const user = optionalEnv("SMTP_USER", "");
  const pass = optionalEnv("SMTP_PASS", "");
  if (!host || !user || !pass) return null;
  transporter = nodemailer.createTransport({
    host,
    port: envInt("SMTP_PORT", 587),
    secure: envInt("SMTP_PORT", 587) === 465,
    auth: { user, pass },
  });
  return transporter;
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  text?: string;
  html?: string;
}): Promise<void> {
  const t = getTransporter();
  const from = optionalEnv("SMTP_FROM", "Atithira <no-reply@atithira.com>");
  if (!t) {
    log.warn({ to: opts.to, subject: opts.subject }, "SMTP not configured — email logged (dev fallback)");
    return;
  }
  try {
    await t.sendMail({ from, ...opts });
    log.info({ to: opts.to, subject: opts.subject }, "Email sent");
  } catch (err) {
    log.error({ err, to: opts.to }, "Email send failed");
    throw err;
  }
}
