import { desc, eq, inArray, sql } from "drizzle-orm";
import { db, rides, users, driverProfiles, vehicles } from "@ridon/db";
import type { VerifyStatus } from "@ridon/shared";

const ACTIVE_STATUSES = ["requested", "bidding", "accepted", "arriving", "in_progress"] as const;

export const adminRepository = {
  liveRides() {
    return db.query.rides.findMany({
      where: inArray(rides.status, [...ACTIVE_STATUSES]),
      orderBy: desc(rides.requestedAt),
      limit: 200,
      with: {
        passenger: { columns: { id: true, fullName: true } },
        driver: { columns: { id: true, fullName: true } },
      },
    });
  },

  listDrivers(opts: { page: number; limit: number }) {
    return db
      .select({
        userId: driverProfiles.userId,
        fullName: users.fullName,
        phone: users.phone,
        rating: driverProfiles.rating,
        totalTrips: driverProfiles.totalTrips,
        isOnline: driverProfiles.isOnline,
        isFemaleSafetyDriver: driverProfiles.isFemaleSafetyDriver,
        licenseVerified: driverProfiles.licenseVerified,
        backgroundCheck: driverProfiles.backgroundCheck,
      })
      .from(driverProfiles)
      .innerJoin(users, eq(users.id, driverProfiles.userId))
      .orderBy(desc(driverProfiles.totalTrips))
      .limit(opts.limit)
      .offset((opts.page - 1) * opts.limit);
  },

  async verifyDriver(driverId: string, decision: VerifyStatus) {
    const [profile] = await db
      .update(driverProfiles)
      .set({ licenseVerified: decision, backgroundCheck: decision })
      .where(eq(driverProfiles.userId, driverId))
      .returning();
    if (profile) {
      await db
        .update(vehicles)
        .set({ documentsVerified: decision })
        .where(eq(vehicles.driverId, driverId));
    }
    return profile;
  },

  listUsers(opts: { page: number; limit: number }) {
    return db.query.users.findMany({
      orderBy: desc(users.createdAt),
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
      columns: { passwordHash: false },
    });
  },

  async metrics() {
    const [[userCounts], [rideCounts], [revenue]] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          drivers: sql<number>`count(*) filter (where ${users.role} = 'driver')::int`,
          passengers: sql<number>`count(*) filter (where ${users.role} = 'passenger')::int`,
        })
        .from(users),
      db
        .select({
          total: sql<number>`count(*)::int`,
          completed: sql<number>`count(*) filter (where ${rides.status} = 'completed')::int`,
          active: sql<number>`count(*) filter (where ${rides.status} in ('requested','bidding','accepted','arriving','in_progress'))::int`,
        })
        .from(rides),
      db
        .select({ gross: sql<string>`coalesce(sum(${rides.finalFare}), 0)` })
        .from(rides)
        .where(eq(rides.status, "completed")),
    ]);
    return {
      users: userCounts!,
      rides: rideCounts!,
      revenue: { currency: "GHS", gross: Number(revenue!.gross) },
    };
  },
};
