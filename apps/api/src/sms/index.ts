import { env } from "../env.js";
import { logger } from "../config/logger.js";

/** SMS provider adapter (spec §3, §10): swap Twilio/Arkesel/Hubtel freely. */
export interface SmsProvider {
  send(to: string, message: string): Promise<void>;
}

/** Dev/test provider: logs the message instead of sending it. */
class ConsoleSmsProvider implements SmsProvider {
  async send(to: string, message: string): Promise<void> {
    logger.info({ to, message }, "📱 [console-sms] would send SMS");
  }
}

/**
 * Twilio adapter placeholder. The Twilio SDK is intentionally not a hard
 * dependency yet; once credentials are provisioned, wire the real client here.
 */
class TwilioSmsProvider implements SmsProvider {
  async send(to: string, message: string): Promise<void> {
    if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM) {
      logger.warn("Twilio not configured; falling back to console log");
      logger.info({ to, message }, "📱 [twilio-fallback] SMS");
      return;
    }
    // TODO(phase-1): integrate `twilio` SDK using env credentials.
    logger.info({ to, message }, "📱 [twilio] SMS (stub)");
  }
}

function build(): SmsProvider {
  switch (env.SMS_PROVIDER) {
    case "twilio":
      return new TwilioSmsProvider();
    // arkesel/hubtel adapters can be added the same way.
    default:
      return new ConsoleSmsProvider();
  }
}

export const sms = build();
