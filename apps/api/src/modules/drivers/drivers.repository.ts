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

  /** Online drivers within a radius (PostGIS) — powers the live map for passengers. */
  async findNearbyOnline(lat: number, lng: number, radiusKm: number) {
    const point = sql`ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography`;
    const res = await db.execute(sql`
      SELECT dp.user_id AS "driverId", dp.current_lat AS lat, dp.current_lng AS lng,
             dp.rating, v.type AS "vehicleType",
             ST_Distance(dp.geog, ${point}) / 1000 AS "distanceKm"
      FROM driver_profiles dp
      JOIN vehicles v ON v.driver_id = dp.user_id AND v.is_active = true
      WHERE dp.is_online = true AND dp.geog IS NOT NULL
        AND ST_DWithin(dp.geog, ${point}, ${radiusKm * 1000})
      ORDER BY "distanceKm" ASC
      LIMIT 30
    `);
    return res.rows as unknown as Array<{
      driverId: string;
      lat: number;
      lng: number;
      rating: string;
      vehicleType: string;
      distanceKm: number;
    }>;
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
