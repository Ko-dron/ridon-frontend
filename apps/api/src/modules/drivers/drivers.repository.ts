import { and, eq, gte, sql } from "drizzle-orm";
import { db, driverProfiles, vehicles, rides } from "@ridon/db";
import type { DriverLocationInput, DriverOnboardInput } from "@ridon/shared";

export const driversRepository = {
  getProfile(userId: string) {
    return db.query.driverProfiles.findFirst({
      where: eq(driverProfiles.userId, userId),
    });
  },

  /** Create the driver profile + first vehicle in a transaction. */
  async onboard(userId: string, input: DriverOnboardInput) {
    return db.transaction(async (tx) => {
      const [profile] = await tx
        .insert(driverProfiles)
        .values({
          userId,
          licenseNumber: input.licenseNumber,
          isFemaleSafetyDriver: input.isFemaleSafetyDriver,
        })
        .onConflictDoUpdate({
          target: driverProfiles.userId,
          set: {
            licenseNumber: input.licenseNumber,
            isFemaleSafetyDriver: input.isFemaleSafetyDriver,
          },
        })
        .returning();

      const [vehicle] = await tx
        .insert(vehicles)
        .values({ driverId: userId, ...input.vehicle })
        .returning();

      return { profile: profile!, vehicle: vehicle! };
    });
  },

  async setStatus(userId: string, isOnline: boolean, headingTo?: string) {
    const [row] = await db
      .update(driverProfiles)
      .set({ isOnline, headingTo: headingTo ?? null, lastSeenAt: new Date() })
      .where(eq(driverProfiles.userId, userId))
      .returning();
    return row;
  },

  async setLocation(userId: string, loc: DriverLocationInput) {
    const [row] = await db
      .update(driverProfiles)
      .set({ currentLat: loc.lat, currentLng: loc.lng, lastSeenAt: new Date() })
      .where(eq(driverProfiles.userId, userId))
      .returning();
    return row;
  },

  /** Online drivers with a known location, joined to their active vehicle. */
  async findOnlineCandidates() {
    const rows = await db
      .select({
        driverId: driverProfiles.userId,
        lat: driverProfiles.currentLat,
        lng: driverProfiles.currentLng,
        rating: driverProfiles.rating,
        isFemaleSafetyDriver: driverProfiles.isFemaleSafetyDriver,
        vehicleType: vehicles.type,
      })
      .from(driverProfiles)
      .innerJoin(
        vehicles,
        and(eq(vehicles.driverId, driverProfiles.userId), eq(vehicles.isActive, true)),
      )
      .where(eq(driverProfiles.isOnline, true));
    return rows;
  },

  /** Completed-ride earnings since a cutoff. */
  async earningsSince(driverId: string, since: Date) {
    const [row] = await db
      .select({
        trips: sql<number>`count(*)::int`,
        gross: sql<string>`coalesce(sum(${rides.finalFare}), 0)`,
      })
      .from(rides)
      .where(
        and(
          eq(rides.driverId, driverId),
          eq(rides.status, "completed"),
          gte(rides.completedAt, since),
        ),
      );
    return row!;
  },
};
