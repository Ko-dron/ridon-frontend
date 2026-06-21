/**
 * Canonical enum values shared by the database, API, and web app.
 * The DB layer (packages/db) mirrors these in pgEnum definitions; keeping the
 * arrays here lets Zod and the frontend reuse the exact same literals.
 */

export const USER_ROLES = ["passenger", "driver", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const GENDERS = ["male", "female", "other", "unspecified"] as const;
export type Gender = (typeof GENDERS)[number];

export const VEHICLE_TYPES = [
  "car_economy",
  "car_comfort",
  "car_premium",
  "car_xl",
  "motorcycle",
  "ebike",
  "scooter",
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const RIDE_STATUSES = [
  "requested",
  "bidding",
  "accepted",
  "arriving",
  "in_progress",
  "completed",
  "cancelled",
  "no_drivers",
] as const;
export type RideStatus = (typeof RIDE_STATUSES)[number];

export const BID_STATUSES = ["pending", "accepted", "rejected", "withdrawn"] as const;
export type BidStatus = (typeof BID_STATUSES)[number];

export const PAY_METHODS = ["momo", "card", "cash", "wallet"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export const PAY_STATUSES = ["pending", "succeeded", "failed", "refunded"] as const;
export type PayStatus = (typeof PAY_STATUSES)[number];

export const TXN_TYPES = ["credit", "debit"] as const;
export type TxnType = (typeof TXN_TYPES)[number];

export const DELIVERY_STATUSES = [
  "requested",
  "accepted",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const VERIFY_STATUSES = ["pending", "approved", "rejected"] as const;
export type VerifyStatus = (typeof VERIFY_STATUSES)[number];

export const SUB_STATUSES = ["active", "expired", "cancelled"] as const;
export type SubStatus = (typeof SUB_STATUSES)[number];
