import type { RideStatus } from "@ridon/shared";
import { getIO } from "./socket.js";

/**
 * Server → client event emitters (spec §7, §12). Centralised so services emit
 * without importing Socket.IO internals. Rooms: ride:{id}, driver:{id},
 * passenger:{id}, admin.
 */

/** A new ride request fanned out to an eligible nearby driver. */
export function emitNewRequest(driverId: string, payload: unknown): void {
  getIO().to(`driver:${driverId}`).emit("driver:new_request", payload);
}

/** A driver placed/updated a bid → notify the passenger + ride room. */
export function emitBidReceived(rideId: string, passengerId: string, payload: unknown): void {
  const io = getIO();
  io.to(`ride:${rideId}`).emit("ride:bid_received", payload);
  io.to(`passenger:${passengerId}`).emit("ride:bid_received", payload);
}

/** Ride status transition → everyone watching the ride. */
export function emitStatusChanged(rideId: string, status: RideStatus, payload: unknown): void {
  getIO().to(`ride:${rideId}`).emit("ride:status_changed", { rideId, status, ...(payload as object) });
}

/** Notify a specific driver their bid was accepted. */
export function emitBidAccepted(driverId: string, payload: unknown): void {
  getIO().to(`driver:${driverId}`).emit("ride:status_changed", payload);
}

/** A new delivery request fanned out to an eligible nearby courier. */
export function emitNewDelivery(driverId: string, payload: unknown): void {
  getIO().to(`driver:${driverId}`).emit("driver:new_delivery", payload);
}

/** Delivery status transition → sender + assigned courier. */
export function emitDeliveryStatus(
  deliveryId: string,
  senderId: string,
  driverId: string | null,
  payload: unknown,
): void {
  const io = getIO();
  const body = { deliveryId, ...(payload as object) };
  io.to(`passenger:${senderId}`).emit("delivery:status_changed", body);
  if (driverId) io.to(`driver:${driverId}`).emit("delivery:status_changed", body);
}

/** Safety alert → ride room + admins. */
export function emitSafetyAlert(rideId: string, payload: unknown): void {
  const io = getIO();
  io.to(`ride:${rideId}`).emit("safety:alert", payload);
  io.to("admin").emit("safety:alert", payload);
}
