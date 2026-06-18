import { and, desc, eq } from "drizzle-orm";
import { db, safetyEvents, trustedContacts } from "@ridon/db";
import type { SafetyEventType } from "@ridon/shared";

export const safetyRepository = {
  async create(input: {
    userId: string;
    type: SafetyEventType;
    rideId?: string;
    lat?: number;
    lng?: number;
    metadata?: Record<string, unknown>;
  }) {
    const [row] = await db
      .insert(safetyEvents)
      .values({
        userId: input.userId,
        type: input.type,
        rideId: input.rideId ?? null,
        lat: input.lat ?? null,
        lng: input.lng ?? null,
        metadata: input.metadata ?? null,
      })
      .returning();
    return row!;
  },

  listTrustedContacts(userId: string) {
    return db.query.trustedContacts.findMany({
      where: eq(trustedContacts.userId, userId),
    });
  },

  listForUser(userId: string) {
    return db.query.safetyEvents.findMany({
      where: eq(safetyEvents.userId, userId),
      orderBy: desc(safetyEvents.createdAt),
    });
  },

  async resolve(id: string, userId: string): Promise<boolean> {
    const rows = await db
      .update(safetyEvents)
      .set({ resolved: true })
      .where(and(eq(safetyEvents.id, id), eq(safetyEvents.userId, userId)))
      .returning({ id: safetyEvents.id });
    return rows.length > 0;
  },
};
