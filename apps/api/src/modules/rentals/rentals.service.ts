import type { EndRentalInput, NearbyRentalsInput, UnlockRentalInput } from "@ridon/shared";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { haversineKm } from "../../lib/geo.js";
import { walletRepository } from "../wallet/wallet.repository.js";
import { rentalsRepository } from "./rentals.repository.js";

export const rentalsService = {
  /** Available vehicles within the radius, nearest first. */
  async nearby(input: NearbyRentalsInput) {
    const origin = { lat: input.lat, lng: input.lng };
    const vehicles = await rentalsRepository.listAvailable();
    return vehicles
      .filter((v) => v.lat != null && v.lng != null)
      .map((v) => ({
        id: v.id,
        type: v.type,
        code: v.code,
        lat: v.lat,
        lng: v.lng,
        batteryLevel: v.batteryLevel,
        pricePerMinute: Number(v.pricePerMinute),
        distanceKm: Math.round(haversineKm(origin, { lat: v.lat!, lng: v.lng! }) * 100) / 100,
      }))
      .filter((v) => v.distanceKm <= input.radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  },

  async unlock(userId: string, input: UnlockRentalInput) {
    const existing = await rentalsRepository.findActiveForUser(userId);
    if (existing) throw conflict("You already have an active rental; end it first");

    const vehicle = await rentalsRepository.findVehicleByCode(input.code);
    if (!vehicle) throw notFound("No vehicle matches that code");
    if (vehicle.status !== "available") throw badRequest("This vehicle is not available");

    const rental = await rentalsRepository.startRental({
      userId,
      vehicleId: vehicle.id,
      ratePerMinute: Number(vehicle.pricePerMinute),
      lat: input.lat,
      lng: input.lng,
    });
    if (!rental) throw badRequest("This vehicle was just unlocked by someone else");

    return { rental, vehicle: { id: vehicle.id, type: vehicle.type, code: vehicle.code } };
  },

  async end(rentalId: string, userId: string, input: EndRentalInput) {
    const rental = await rentalsRepository.findById(rentalId);
    if (!rental) throw notFound("Rental not found");
    if (rental.userId !== userId) throw forbidden("This is not your rental");
    if (rental.status !== "active") throw badRequest("This rental has already ended");

    // Bill whole minutes, minimum one, against the rate snapshotted at unlock.
    const elapsedMs = Date.now() - new Date(rental.startedAt).getTime();
    const minutes = Math.max(1, Math.ceil(elapsedMs / 60_000));
    const cost = Math.round(minutes * Number(rental.ratePerMinute) * 100) / 100;

    // Charge the wallet first so the vehicle is only freed once the ride is paid.
    try {
      await walletRepository.adjust({
        userId,
        amount: cost,
        type: "debit",
        reference: `rental:${rentalId}`,
      });
    } catch (err) {
      if (err instanceof Error && err.message === "insufficient_funds") {
        throw badRequest("Insufficient wallet balance to end this rental; top up to continue");
      }
      throw err;
    }

    const completed = await rentalsRepository.completeRental({
      rentalId,
      vehicleId: rental.vehicleId,
      minutes,
      cost,
      lat: input.lat,
      lng: input.lng,
    });
    return { rental: completed, minutes, cost };
  },

  async get(rentalId: string, userId: string) {
    const rental = await rentalsRepository.findById(rentalId);
    if (!rental) throw notFound("Rental not found");
    if (rental.userId !== userId) throw forbidden("This is not your rental");
    return rental;
  },

  list(userId: string, page: number, limit: number) {
    return rentalsRepository.listForUser(userId, { page, limit });
  },
};
