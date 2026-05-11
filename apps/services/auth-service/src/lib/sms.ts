import twilio from "twilio";
import { createLogger, optionalEnv } from "@atithira/shared-utils";

const log = createLogger("sms");

let client: ReturnType<typeof twilio> | null = null;

function getClient() {
  const sid = optionalEnv("TWILIO_ACCOUNT_SID", "");
  const token = optionalEnv("TWILIO_AUTH_TOKEN", "");
  if (!sid || !token) return null;
  if (!client) client = twilio(sid, token);
  return client;
}

export async function sendSms(to: string, body: string): Promise<void> {
  const c = getClient();
  const from = optionalEnv("TWILIO_PHONE_NUMBER", "");
  if (!c || !from) {
    log.warn({ to, body }, "Twilio not configured — SMS logged (dev fallback)");
    return;
  }
  try {
    await c.messages.create({ to, from, body });
    log.info({ to }, "SMS sent");
  } catch (err) {
    log.error({ err, to }, "Twilio send failed");
    throw err;
  }
}
