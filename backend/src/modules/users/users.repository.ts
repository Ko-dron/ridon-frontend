import { and, eq } from "drizzle-orm";
import { db, users, trustedContacts } from "@ridon/db";
import type { TrustedContactInput, UpdateProfileInput } from "@ridon/shared";

export const usersRepository = {
  async updateProfile(userId: string, input: UpdateProfileInput) {
    const [row] = await db
      .update(users)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return row;
  },

  listTrustedContacts(userId: string) {
    return db.query.trustedContacts.findMany({
      where: eq(trustedContacts.userId, userId),
    });
  },

  async addTrustedContact(userId: string, input: TrustedContactInput) {
    const [row] = await db
      .insert(trustedContacts)
      .values({ userId, ...input })
      .returning();
    return row;
  },

  async deleteTrustedContact(userId: string, id: string): Promise<boolean> {
    const deleted = await db
      .delete(trustedContacts)
      .where(and(eq(trustedContacts.id, id), eq(trustedContacts.userId, userId)))
      .returning({ id: trustedContacts.id });
    return deleted.length > 0;
  },
};
