import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { db, organizations, orgMembers, rides, users } from "@ridon/db";
import type { OrgRole } from "@ridon/shared";

export type OrganizationRow = typeof organizations.$inferSelect;

export const organizationsRepository = {
  async create(input: {
    ownerId: string;
    name: string;
    billingEmail?: string;
    monthlyBudget?: number;
  }) {
    return db.transaction(async (tx) => {
      const [org] = await tx
        .insert(organizations)
        .values({
          ownerId: input.ownerId,
          name: input.name,
          billingEmail: input.billingEmail ?? null,
          monthlyBudget: input.monthlyBudget != null ? input.monthlyBudget.toFixed(2) : null,
        })
        .returning();
      await tx.insert(orgMembers).values({ orgId: org!.id, userId: input.ownerId, role: "owner" });
      return org!;
    });
  },

  findById(id: string) {
    return db.query.organizations.findFirst({
      where: eq(organizations.id, id),
      with: {
        members: { with: { user: { columns: { id: true, fullName: true, phone: true } } } },
      },
    });
  },

  /** Organizations the user belongs to, with their role. */
  async listForUser(userId: string) {
    const rows = await db
      .select({
        id: organizations.id,
        name: organizations.name,
        role: orgMembers.role,
        monthlyBudget: organizations.monthlyBudget,
      })
      .from(orgMembers)
      .innerJoin(organizations, eq(organizations.id, orgMembers.orgId))
      .where(eq(orgMembers.userId, userId))
      .orderBy(desc(organizations.createdAt));
    return rows;
  },

  membership(orgId: string, userId: string) {
    return db.query.orgMembers.findFirst({
      where: and(eq(orgMembers.orgId, orgId), eq(orgMembers.userId, userId)),
    });
  },

  async addMember(orgId: string, userId: string, role: OrgRole) {
    const [row] = await db
      .insert(orgMembers)
      .values({ orgId, userId, role })
      .onConflictDoNothing()
      .returning();
    return row ?? null;
  },

  async removeMember(orgId: string, userId: string): Promise<boolean> {
    const removed = await db
      .delete(orgMembers)
      .where(and(eq(orgMembers.orgId, orgId), eq(orgMembers.userId, userId)))
      .returning({ id: orgMembers.id });
    return removed.length > 0;
  },

  /** Bill a completed ride to the org (only the ride's own passenger may do so). */
  async chargeRide(orgId: string, rideId: string, passengerId: string) {
    const [row] = await db
      .update(rides)
      .set({ orgId })
      .where(
        and(
          eq(rides.id, rideId),
          eq(rides.passengerId, passengerId),
          eq(rides.status, "completed"),
          sql`${rides.orgId} is null`,
        ),
      )
      .returning();
    return row ?? null;
  },

  /** Totals + per-member breakdown of rides billed to the org in a window. */
  async statement(orgId: string, from: Date, to: Date) {
    const where = and(
      eq(rides.orgId, orgId),
      gte(rides.completedAt, from),
      lte(rides.completedAt, to),
    );

    const [totals] = await db
      .select({
        trips: sql<number>`count(*)::int`,
        amount: sql<string>`coalesce(sum(${rides.finalFare}), 0)`,
      })
      .from(rides)
      .where(where);

    const byMember = await db
      .select({
        userId: rides.passengerId,
        name: users.fullName,
        trips: sql<number>`count(*)::int`,
        amount: sql<string>`coalesce(sum(${rides.finalFare}), 0)`,
      })
      .from(rides)
      .innerJoin(users, eq(users.id, rides.passengerId))
      .where(where)
      .groupBy(rides.passengerId, users.fullName);

    return {
      trips: totals?.trips ?? 0,
      amount: Number(totals?.amount ?? 0),
      byMember: byMember.map((m) => ({ ...m, amount: Number(m.amount) })),
    };
  },
};
