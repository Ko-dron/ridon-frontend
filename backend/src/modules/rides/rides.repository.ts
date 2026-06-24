import { and, desc, eq, ne, or, sql } from "drizzle-orm";
import { db, rides, rideBids, ratings, vehicles, driverProfiles } from "@ridon/db";
import type { RideStatus, VehicleType } from "@ridon/shared";

export type RideRow = typeof rides.$inferSelect;

const money = (n: number) => n.toFixed(2);

export const ridesRepository = {
  async create(input: {
    passengerId: string;
    transportType: VehicleType;
    safetyMode: boolean;
    pickup: { lat: number; lng: number; address: string };
    dropoff: { lat: number; lng: number; address: string };
    distanceKm: number;
    suggestedFare: number;
    passengerOffer?: number;
    status: RideStatus;
  }) {
    const [row] = await db
      .insert(rides)
      .values({
        passengerId: input.passengerId,
        transportType: input.transportType,
        safetyMode: input.safetyMode,
        status: input.status,
        pickupLat: input.pickup.lat,
        pickupLng: input.pickup.lng,
        pickupAddress: input.pickup.address,
        dropoffLat: input.dropoff.lat,
        dropoffLng: input.dropoff.lng,
        dropoffAddress: input.dropoff.address,
        distanceKm: money(input.distanceKm),
        suggestedFare: money(input.suggestedFare),
        passengerOffer: input.passengerOffer != null ? money(input.passengerOffer) : null,
      })
      .returning();
    return row!;
  },

  findById(id: string) {
    return db.query.rides.findFirst({
      where: eq(rides.id, id),
      with: {
        bids: { orderBy: (b, { asc }) => [asc(b.amount)] },
        driver: { columns: { id: true, fullName: true, phone: true, profilePhotoUrl: true } },
        vehicle: true,
      },
    });
  },

  findByIdRaw(id: string) {
    return db.query.rides.findFirst({ where: eq(rides.id, id) });
  },

  /** Read-only ride + driver/vehicle/live-location for the public share page. */
  async findForShare(id: string) {
    const ride = await db.query.rides.findFirst({
      where: eq(rides.id, id),
      with: {
        driver: { columns: { id: true, fullName: true, profilePhotoUrl: true } },
        vehicle: true,
      },
    });
    if (!ride) return null;
    const location = ride.driverId
      ? await db.query.driverProfiles.findFirst({
          where: eq(driverProfiles.userId, ride.driverId),
          columns: { currentLat: true, currentLng: true, lastSeenAt: true },
        })
      : null;
    return { ride, location };
  },

  listForUser(userId: string, opts: { page: number; limit: number }) {
    return db.query.rides.findMany({
      where: or(eq(rides.passengerId, userId), eq(rides.driverId, userId)),
      orderBy: desc(rides.requestedAt),
      limit: opts.limit,
      offset: (opts.page - 1) * opts.limit,
    });
  },

  listBids(rideId: string) {
    return db.query.rideBids.findMany({
      where: eq(rideBids.rideId, rideId),
      orderBy: (b, { asc }) => [asc(b.amount)],
      with: {
        driver: { columns: { id: true, fullName: true, profilePhotoUrl: true } },
      },
    });
  },

  async findActiveVehicle(driverId: string) {
    return db.query.vehicles.findFirst({
      where: and(eq(vehicles.driverId, driverId), eq(vehicles.isActive, true)),
    });
  },

  /** Upsert a driver's bid: one live bid per driver per ride. */
  async placeBid(input: { rideId: string; driverId: string; amount: number; etaMinutes?: number }) {
    const existing = await db.query.rideBids.findFirst({
      where: and(eq(rideBids.rideId, input.rideId), eq(rideBids.driverId, input.driverId)),
    });
    if (existing) {
      const [row] = await db
        .update(rideBids)
        .set({ amount: money(input.amount), etaMinutes: input.etaMinutes ?? null, status: "pending" })
        .where(eq(rideBids.id, existing.id))
        .returning();
      return row!;
    }
    const [row] = await db
      .insert(rideBids)
      .values({
        rideId: input.rideId,
        driverId: input.driverId,
        amount: money(input.amount),
        etaMinutes: input.etaMinutes ?? null,
      })
      .returning();
    return row!;
  },

  /** Accept a bid atomically: assign driver/vehicle/fare, reject the rest. */
  async acceptBid(rideId: string, bidId: string) {
    return db.transaction(async (tx) => {
      const bid = await tx.query.rideBids.findFirst({ where: eq(rideBids.id, bidId) });
      if (!bid || bid.rideId !== rideId) return null;

      const vehicle = await tx.query.vehicles.findFirst({
        where: and(eq(vehicles.driverId, bid.driverId), eq(vehicles.isActive, true)),
      });

      const [ride] = await tx
        .update(rides)
        .set({
          driverId: bid.driverId,
          vehicleId: vehicle?.id ?? null,
          finalFare: bid.amount,
          status: "accepted",
          acceptedAt: new Date(),
        })
        .where(eq(rides.id, rideId))
        .returning();

      await tx.update(rideBids).set({ status: "accepted" }).where(eq(rideBids.id, bidId));
      await tx
        .update(rideBids)
        .set({ status: "rejected" })
        .where(and(eq(rideBids.rideId, rideId), ne(rideBids.id, bidId)));

      return { ride: ride!, bid };
    });
  },

  async updateStatus(id: string, status: RideStatus, patch: Partial<RideRow> = {}) {
    const [row] = await db
      .update(rides)
      .set({ status, ...patch })
      .where(eq(rides.id, id))
      .returning();
    return row!;
  },

  /** Insert a rating and recompute the ratee's average if they are a driver. */
  async addRating(input: { rideId: string; raterId: string; rateeId: string; score: number; comment?: string }) {
    return db.transaction(async (tx) => {
      const [row] = await tx
        .insert(ratings)
        .values({
          rideId: input.rideId,
          raterId: input.raterId,
          rateeId: input.rateeId,
          score: input.score,
          comment: input.comment ?? null,
        })
        .returning();

      const driver = await tx.query.driverProfiles.findFirst({
        where: eq(driverProfiles.userId, input.rateeId),
      });
      if (driver) {
        const all = await tx.query.ratings.findMany({ where: eq(ratings.rateeId, input.rateeId) });
        const avg = all.reduce((s, r) => s + r.score, 0) / all.length;
        await tx
          .update(driverProfiles)
          .set({ rating: avg.toFixed(2) })
          .where(eq(driverProfiles.userId, input.rateeId));
      }
      return row!;
    });
  },

  async incrementDriverTrips(driverId: string) {
    await db
      .update(driverProfiles)
      .set({ totalTrips: sql`${driverProfiles.totalTrips} + 1` })
      .where(eq(driverProfiles.userId, driverId));
  },

  existingRating(rideId: string, raterId: string) {
    return db.query.ratings.findFirst({
      where: and(eq(ratings.rideId, rideId), eq(ratings.raterId, raterId)),
    });
  },
};
