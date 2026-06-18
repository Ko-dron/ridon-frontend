import { randomInt } from "node:crypto";
import type {
  ConfirmDeliveryInput,
  CreateDeliveryInput,
  DeliveryStatus,
  DeliveryStatusUpdateInput,
} from "@ridon/shared";
import { badRequest, forbidden, notFound } from "../../lib/errors.js";
import { calculateFare } from "../../services/fare.service.js";
import { mapsProvider } from "../../services/maps.service.js";
import { rankDrivers } from "../../services/matching.service.js";
import { driversRepository } from "../drivers/drivers.repository.js";
import { emitDeliveryStatus, emitNewDelivery } from "../../realtime/emit.js";
import { deliveriesRepository, type DeliveryRow } from "./deliveries.repository.js";

/** Couriers ride motorcycles; price delivery on the motorcycle tariff (spec §11). */
const COURIER_VEHICLE = "motorcycle" as const;

/** Allowed courier-driven status transitions. */
const NEXT_STATUS: Record<string, DeliveryStatus[]> = {
  accepted: ["picked_up"],
  picked_up: ["in_transit"],
  in_transit: [],
};

function generateConfirmationCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

function assertParticipant(d: DeliveryRow, userId: string) {
  if (d.senderId !== userId && d.driverId !== userId) {
    throw forbidden("You are not part of this delivery");
  }
}

export const deliveriesService = {
  async create(senderId: string, input: CreateDeliveryInput) {
    const route = await mapsProvider.route(input.pickup, input.dropoff);
    const fare = calculateFare({
      transportType: COURIER_VEHICLE,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
    });

    const delivery = await deliveriesRepository.create({
      senderId,
      category: input.category,
      pickup: input.pickup,
      dropoff: input.dropoff,
      receiverName: input.receiverName,
      receiverPhone: input.receiverPhone,
      confirmationCode: generateConfirmationCode(),
      fare: fare.suggestedFare,
    });

    // Fan out to nearby online couriers (spec §12).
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
      { transportType: COURIER_VEHICLE },
    );

    for (const d of ranked) {
      emitNewDelivery(d.driverId, {
        deliveryId: delivery.id,
        category: delivery.category,
        pickup: { lat: delivery.pickupLat, lng: delivery.pickupLng, address: delivery.pickupAddress },
        dropoff: { lat: delivery.dropoffLat, lng: delivery.dropoffLng, address: delivery.dropoffAddress },
        fare: Number(delivery.fare),
        etaToPickupKm: d.distanceKm,
      });
    }

    // The code goes to the sender to relay to the receiver; the courier enters it on delivery.
    return { delivery, fare, matchedCouriers: ranked.length };
  },

  async get(id: string, userId: string) {
    const delivery = await deliveriesRepository.findById(id);
    if (!delivery) throw notFound("Delivery not found");
    assertParticipant(delivery as unknown as DeliveryRow, userId);
    // Only the sender sees the confirmation code; the courier must be told it by the receiver.
    if (delivery.senderId !== userId) {
      const { confirmationCode: _omit, ...safe } = delivery;
      return safe;
    }
    return delivery;
  },

  list(userId: string, page: number, limit: number) {
    return deliveriesRepository.listForUser(userId, { page, limit });
  },

  async accept(id: string, driverId: string) {
    const delivery = await deliveriesRepository.findByIdRaw(id);
    if (!delivery) throw notFound("Delivery not found");
    if (delivery.senderId === driverId) throw forbidden("You cannot deliver your own parcel");
    if (delivery.status !== "requested") throw badRequest("This delivery is no longer available");

    const assigned = await deliveriesRepository.assignDriver(id, driverId);
    if (!assigned) throw badRequest("This delivery was just claimed by another courier");

    emitDeliveryStatus(id, assigned.senderId, driverId, { status: "accepted", driverId });
    return assigned;
  },

  async advance(id: string, driverId: string, input: DeliveryStatusUpdateInput) {
    const delivery = await deliveriesRepository.findByIdRaw(id);
    if (!delivery) throw notFound("Delivery not found");
    if (delivery.driverId !== driverId) throw forbidden("Only the assigned courier can update this");
    if (!NEXT_STATUS[delivery.status]?.includes(input.status)) {
      throw badRequest(`Cannot move from ${delivery.status} to ${input.status}`);
    }

    const updated = await deliveriesRepository.updateStatus(id, input.status);
    emitDeliveryStatus(id, updated.senderId, driverId, { status: input.status });
    return updated;
  },

  async confirm(id: string, driverId: string, input: ConfirmDeliveryInput) {
    const delivery = await deliveriesRepository.findByIdRaw(id);
    if (!delivery) throw notFound("Delivery not found");
    if (delivery.driverId !== driverId) throw forbidden("Only the assigned courier can confirm");
    if (delivery.status !== "in_transit" && delivery.status !== "picked_up") {
      throw badRequest("Delivery must be picked up before it can be completed");
    }
    if (delivery.confirmationCode !== input.code) throw badRequest("Incorrect confirmation code");

    const updated = await deliveriesRepository.updateStatus(id, "delivered");
    emitDeliveryStatus(id, updated.senderId, driverId, { status: "delivered" });
    return updated;
  },

  async cancel(id: string, userId: string) {
    const delivery = await deliveriesRepository.findByIdRaw(id);
    if (!delivery) throw notFound("Delivery not found");
    assertParticipant(delivery, userId);
    if (["delivered", "cancelled"].includes(delivery.status)) {
      throw badRequest("Delivery already finalised");
    }
    const updated = await deliveriesRepository.updateStatus(id, "cancelled");
    emitDeliveryStatus(id, updated.senderId, updated.driverId, { status: "cancelled", by: userId });
    return updated;
  },
};
