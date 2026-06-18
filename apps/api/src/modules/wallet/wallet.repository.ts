import { desc, eq } from "drizzle-orm";
import { db, wallets, walletTxns } from "@ridon/db";

const money = (n: number) => n.toFixed(2);

export const walletRepository = {
  async getOrCreate(userId: string) {
    const existing = await db.query.wallets.findFirst({ where: eq(wallets.userId, userId) });
    if (existing) return existing;
    const [row] = await db.insert(wallets).values({ userId }).onConflictDoNothing().returning();
    return row ?? (await db.query.wallets.findFirst({ where: eq(wallets.userId, userId) }))!;
  },

  listTxns(userId: string, opts: { page: number; limit: number }) {
    return db.query.walletTxns.findMany({
      where: eq(walletTxns.userId, userId),
      orderBy: desc(walletTxns.createdAt),
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
    });
  },

  /** Atomic credit/debit: adjust balance + append a ledger row. */
  async adjust(input: { userId: string; amount: number; type: "credit" | "debit"; reference?: string }) {
    return db.transaction(async (tx) => {
      const wallet =
        (await tx.query.wallets.findFirst({ where: eq(wallets.userId, input.userId) })) ??
        (await tx.insert(wallets).values({ userId: input.userId }).returning())[0]!;

      const current = Number(wallet.balance);
      const delta = input.type === "credit" ? input.amount : -input.amount;
      const next = Math.round((current + delta) * 100) / 100;
      if (next < 0) throw new Error("insufficient_funds");

      await tx.update(wallets).set({ balance: money(next) }).where(eq(wallets.userId, input.userId));
      const [txn] = await tx
        .insert(walletTxns)
        .values({
          userId: input.userId,
          amount: money(input.amount),
          type: input.type,
          reference: input.reference ?? null,
          balanceAfter: money(next),
        })
        .returning();
      return { balanceAfter: next, txn: txn! };
    });
  },
};
