import type { SafetyEventInput, SosInput } from "@ridon/shared";
import { logger } from "../../config/logger.js";
import { notFound } from "../../lib/errors.js";
import { buildShareUrl } from "../../lib/share.js";
import { emitSafetyAlert } from "../../realtime/emit.js";
import { sms } from "../../sms/index.js";
import { safetyRepository } from "./safety.repository.js";

export const safetyService = {
  /** Panic button: log the SOS, alert ride room + admins, text trusted contacts. */
  async sos(userId: string, input: SosInput) {
    const event = await safetyRepository.create({
      userId,
      type: "sos",
      rideId: input.rideId,
      lat: input.lat,
      lng: input.lng,
      metadata: input.note ? { note: input.note } : undefined,
    });

    const shareUrl = input.rideId ? buildShareUrl(input.rideId) : undefined;

    if (input.rideId) {
      emitSafetyAlert(input.rideId, {
        rideId: input.rideId,
        type: "sos",
        lat: input.lat,
        lng: input.lng,
        at: event.createdAt,
      });
    }

    const contacts = await safetyRepository.listTrustedContacts(userId);
    const message = shareUrl
      ? `🚨 RIDON SOS: I need help. Track my trip live: ${shareUrl}`
      : `🚨 RIDON SOS: I need help. Last location: ${input.lat ?? "?"}, ${input.lng ?? "?"}`;
    await Promise.allSettled(contacts.map((c) => sms.send(c.phone, message)));

    logger.warn({ userId, rideId: input.rideId, contacts: contacts.length }, "SOS raised");
    return { event, shareUrl, notified: contacts.length };
  },

  /** Log a passive safety signal (route deviation, unexpected stop) + alert watchers. */
  async logEvent(userId: string, input: SafetyEventInput) {
    const event = await safetyRepository.create({
      userId,
      type: input.type,
      rideId: input.rideId,
      lat: input.lat,
      lng: input.lng,
      metadata: input.metadata,
    });

    if (input.rideId) {
      emitSafetyAlert(input.rideId, {
        rideId: input.rideId,
        type: input.type,
        lat: input.lat,
        lng: input.lng,
        at: event.createdAt,
      });
    }
    return event;
  },

  list(userId: string) {
    return safetyRepository.listForUser(userId);
  },

  async resolve(id: string, userId: string) {
    const ok = await safetyRepository.resolve(id, userId);
    if (!ok) throw notFound("Safety event not found");
  },
};
