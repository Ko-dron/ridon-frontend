import { and, eq, gt, isNull } from "drizzle-orm";
import { db, users, wallets, refreshTokens, otpCodes } from "@ridon/db";
import type { Gender, UserRole } from "@ridon/shared";

export type UserRow = typeof users.$inferSelect;

export const authRepository = {
  findByPhone(phone: string) {
    return db.query.users.findFirst({ where: eq(users.phone, phone) });
  },

  findByEmail(email: string) {
    return db.query.users.findFirst({ where: eq(users.email, email) });
  },

  findById(id: string) {
    return db.query.users.findFirst({ where: eq(users.id, id) });
  },

  /** Find by phone OR email (login identifier). */
  async findByIdentifier(identifier: string): Promise<UserRow | undefined> {
    if (identifier.includes("@")) {
      return this.findByEmail(identifier.toLowerCase());
    }
    return this.findByPhone(identifier);
  },

  async createUser(input: {
    fullName: string;
    phone: string;
    email?: string;
    passwordHash: string;
    role: UserRole;
    gender: Gender;
  }): Promise<UserRow> {
    const [user] = await db.insert(users).values(input).returning();
    // Every user gets a wallet (spec §6.2).
    await db.insert(wallets).values({ userId: user!.id }).onConflictDoNothing();
    return user!;
  },

  async setPhoneVerified(phone: string) {
    await db.update(users).set({ isPhoneVerified: true }).where(eq(users.phone, phone));
  },

  // --- refresh tokens (hashed, rotating) ---
  async storeRefreshToken(userId: string, tokenHash: string, expiresAt: Date) {
    await db.insert(refreshTokens).values({ userId, tokenHash, expiresAt });
  },

  findValidRefreshToken(tokenHash: string) {
    return db.query.refreshTokens.findFirst({
      where: and(
        eq(refreshTokens.tokenHash, tokenHash),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date()),
      ),
    });
  },

  async revokeRefreshToken(tokenHash: string) {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.tokenHash, tokenHash));
  },

  async revokeAllForUser(userId: string) {
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
  },

  // --- OTP ---
  async storeOtp(phone: string, codeHash: string, expiresAt: Date) {
    await db.insert(otpCodes).values({ phone, codeHash, expiresAt });
  },

  findValidOtp(phone: string, codeHash: string) {
    return db.query.otpCodes.findFirst({
      where: and(
        eq(otpCodes.phone, phone),
        eq(otpCodes.codeHash, codeHash),
        isNull(otpCodes.consumedAt),
        gt(otpCodes.expiresAt, new Date()),
      ),
    });
  },

  async consumeOtp(id: string) {
    await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, id));
  },
};
