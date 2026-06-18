import type {
  AcceptBidInput,
  CreateRideInput,
  PlaceBidInput,
  RateRideInput,
  RideQuoteInput,
} from "@ridon/shared";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { buildShareUrl } from "../../lib/share.js";
import { verifyShareToken } from "../../lib/jwt.js";
import { calculateFare } from "../../services/fare.service.js";
import { demandPredictor } from "../../services/ai.service.js";
import { mapsProvider } from "../../services/maps.service.js";
import { rankDrivers } from "../../services/matching.service.js";
import { driversRepository } from "../drivers/drivers.repository.js";
import {
  emitBidAccepted,
  emitBidReceived,
  emitNewRequest,
  emitStatusChanged,
} from "../../realtime/emit.js";
import { ridesRepository, type RideRow } from "./rides.repository.js";

/** Statuses where a driver may still bid / a passenger may still pick. */
const BIDDABLE = new Set<RideRow["status"]>(["requested", "bidding"]);

function assertParticipant(ride: RideRow, userId: string) {
  if (ride.passengerId !== userId && ride.driverId !== userId) {
    throw forbidden("You are not part of this ride");
  }
}

export const ridesService = {
  async quote(input: RideQuoteInput) {
    const route = await mapsProvider.route(input.pickup, input.dropoff);
    const { surgeMultiplier } = demandPredictor.predict(input.pickup);
    return calculateFare({
      transportType: input.transportType,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      surge: () => surgeMultiplier,
    });
  },

  async create(passengerId: string, input: CreateRideInput) {
    const route = await mapsProvider.route(input.pickup, input.dropoff);
    const { surgeMultiplier } = demandPredictor.predict(input.pickup);
    const fare = calculateFare({
      transportType: input.transportType,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      surge: () => surgeMultiplier,
    });

    const ride = await ridesRepository.create({
      passengerId,
      transportType: input.transportType,
      safetyMode: input.safetyMode,
      pickup: input.pickup,
      dropoff: input.dropoff,
      distanceKm: fare.distanceKm,
      suggestedFare: fare.suggestedFare,
      passengerOffer: input.passengerOffer,
      status: input.passengerOffer != null ? "bidding" : "requested",
    });

    // Fan out to eligible nearby drivers (spec §12).
    const candidates = await driversRepository.findOnlineCandidates();
    const ranked = rankDrivers(
      input.pickup,
      candidates
        .filter((c) => c.lat != null && c.lng != null)
        .map((c) => ({
          driverId: c.driverId,
          lat: c.lat as number,
          lng: c.lng as number,
          rating: Number(c.rating),
          vehicleType: c.vehicleType,
          isFemaleSafetyDriver: c.isFemaleSafetyDriver,
        })),
      { transportType: input.transportType, safetyMode: input.safetyMode },
    );

    if (ranked.length === 0) {
      const updated = await ridesRepository.updateStatus(ride.id, "no_drivers");
      return { ride: updated, matchedDrivers: 0, fare };
    }

    for (const d of ranked) {
      emitNewRequest(d.driverId, {
        rideId: ride.id,
        transportType: ride.transportType,
        pickup: { lat: ride.pickupLat, lng: ride.pickupLng, address: ride.pickupAddress },
        dropoff: { lat: ride.dropoffLat, lng: ride.dropoffLng, address: ride.dropoffAddress },
        distanceKm: Number(ride.distanceKm),
        suggestedFare: Number(ride.suggestedFare),
        passengerOffer: ride.passengerOffer != null ? Number(ride.passengerOffer) : null,
        safetyMode: ride.safetyMode,
        etaToPickupKm: d.distanceKm,
      });
    }

    return { ride, matchedDrivers: ranked.length, fare };
  },

  async get(id: string, userId: string) {
    const ride = await ridesRepository.findById(id);
    if (!ride) throw notFound("Ride not found");
    assertParticipant(ride as unknown as RideRow, userId);
    return ride;
  },

  list(userId: string, page: number, limit: number) {
    return ridesRepository.listForUser(userId, { page, limit });
  },

  async placeBid(rideId: string, driverId: string, input: PlaceBidInput) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    if (ride.passengerId === driverId) throw forbidden("You cannot bid on your own ride");
    if (!BIDDABLE.has(ride.status)) throw badRequest("This ride is no longer accepting bids");

    if (ride.status === "requested") {
      await ridesRepository.updateStatus(rideId, "bidding");
    }
    const bid = await ridesRepository.placeBid({ rideId, driverId, ...input });
    emitBidReceived(rideId, ride.passengerId, {
      rideId,
      bid: { id: bid.id, driverId, amount: Number(bid.amount), etaMinutes: bid.etaMinutes },
    });
    return bid;
  },

  async listBids(rideId: string, userId: string) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    if (ride.passengerId !== userId) throw forbidden("Only the passenger can view bids");
    return ridesRepository.listBids(rideId);
  },

  async acceptBid(rideId: string, passengerId: string, input: AcceptBidInput) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    if (ride.passengerId !== passengerId) throw forbidden("Only the passenger can accept a bid");
    if (!BIDDABLE.has(ride.status)) throw badRequest("This ride can no longer be assigned");

    const result = await ridesRepository.acceptBid(rideId, input.bidId);
    if (!result) throw notFound("Bid not found");

    emitStatusChanged(rideId, "accepted", {
      driverId: result.ride.driverId,
      finalFare: Number(result.ride.finalFare),
    });
    emitBidAccepted(result.bid.driverId, {
      rideId,
      status: "accepted",
      finalFare: Number(result.ride.finalFare),
    });
    return result.ride;
  },

  async cancel(rideId: string, userId: string, reason?: string) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    assertParticipant(ride, userId);
    if (["completed", "cancelled"].includes(ride.status)) {
      throw badRequest("Ride already finalised");
    }
    const updated = await ridesRepository.updateStatus(rideId, "cancelled", {
      cancelledAt: new Date(),
      cancelReason: reason ?? null,
    });
    emitStatusChanged(rideId, "cancelled", { by: userId });
    return updated;
  },

  async start(rideId: string, driverId: string) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    if (ride.driverId !== driverId) throw forbidden("Only the assigned driver can start this ride");
    if (!["accepted", "arriving"].includes(ride.status)) {
      throw badRequest("Ride cannot be started from its current state");
    }
    const updated = await ridesRepository.updateStatus(rideId, "in_progress", {
      startedAt: new Date(),
    });
    emitStatusChanged(rideId, "in_progress", {});
    return updated;
  },

  async complete(rideId: string, driverId: string) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    if (ride.driverId !== driverId) throw forbidden("Only the assigned driver can complete this ride");
    if (ride.status !== "in_progress") throw badRequest("Ride is not in progress");
    const updated = await ridesRepository.updateStatus(rideId, "completed", {
      completedAt: new Date(),
      finalFare: ride.finalFare ?? ride.suggestedFare,
    });
    await ridesRepository.incrementDriverTrips(driverId);
    emitStatusChanged(rideId, "completed", { finalFare: Number(updated.finalFare) });
    return updated;
  },

  /** Mint a public, read-only share link for an ongoing ride (spec §9). */
  async getShareLink(rideId: string, userId: string) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    assertParticipant(ride, userId);
    return { url: buildShareUrl(rideId), expiresInHours: 2 };
  },

  /** Resolve a share token to a privacy-safe ride snapshot (no auth, no PII leak). */
  async resolveShare(token: string) {
    let rideId: string;
    try {
      ({ rideId } = verifyShareToken(token));
    } catch {
      throw notFound("This share link is invalid or has expired");
    }
    const result = await ridesRepository.findForShare(rideId);
    if (!result) throw notFound("Ride not found");
    const { ride, location } = result;
    return {
      status: ride.status,
      transportType: ride.transportType,
      pickup: { lat: ride.pickupLat, lng: ride.pickupLng, address: ride.pickupAddress },
      dropoff: { lat: ride.dropoffLat, lng: ride.dropoffLng, address: ride.dropoffAddress },
      driver: ride.driver
        ? { name: ride.driver.fullName, photoUrl: ride.driver.profilePhotoUrl }
        : null,
      vehicle: ride.vehicle
        ? {
            make: ride.vehicle.make,
            model: ride.vehicle.model,
            color: ride.vehicle.color,
            plateNumber: ride.vehicle.plateNumber,
          }
        : null,
      driverLocation:
        location?.currentLat != null && location?.currentLng != null
          ? { lat: location.currentLat, lng: location.currentLng, at: location.lastSeenAt }
          : null,
    };
  },

  async rate(rideId: string, raterId: string, input: RateRideInput) {
    const ride = await ridesRepository.findByIdRaw(rideId);
    if (!ride) throw notFound("Ride not found");
    assertParticipant(ride, raterId);
    if (ride.status !== "completed") throw badRequest("You can only rate a completed ride");

    const rateeId = ride.passengerId === raterId ? ride.driverId : ride.passengerId;
    if (!rateeId) throw badRequest("Nothing to rate on this ride");

    const dupe = await ridesRepository.existingRating(rideId, raterId);
    if (dupe) throw badRequest("You have already rated this ride");

    return ridesRepository.addRating({ rideId, raterId, rateeId, ...input });
  },
};
