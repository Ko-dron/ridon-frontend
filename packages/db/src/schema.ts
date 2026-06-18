import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  integer,
  numeric,
  doublePrecision,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ---------- enums ---------- */
export const userRole = pgEnum("user_role", ["passenger", "driver", "admin"]);
export const genderEnum = pgEnum("gender", ["male", "female", "other", "unspecified"]);
export const vehicleType = pgEnum("vehicle_type", [
  "car_economy",
  "car_comfort",
  "car_premium",
  "car_xl",
  "motorcycle",
  "ebike",
  "scooter",
]);
export const rideStatus = pgEnum("ride_status", [
  "requested",
  "bidding",
  "accepted",
  "arriving",
  "in_progress",
  "completed",
  "cancelled",
  "no_drivers",
]);
export const bidStatus = pgEnum("bid_status", ["pending", "accepted", "rejected", "withdrawn"]);
export const payMethod = pgEnum("pay_method", ["momo", "card", "cash", "wallet"]);
export const payStatus = pgEnum("pay_status", ["pending", "succeeded", "failed", "refunded"]);
export const txnType = pgEnum("txn_type", ["credit", "debit"]);
export const deliveryStatus = pgEnum("delivery_status", [
  "requested",
  "accepted",
  "picked_up",
  "in_transit",
  "delivered",
  "cancelled",
]);
export const verifyStatus = pgEnum("verify_status", ["pending", "approved", "rejected"]);
export const subStatus = pgEnum("sub_status", ["active", "expired", "cancelled"]);
export const rentalVehicleType = pgEnum("rental_vehicle_type", ["bike", "scooter", "ebike"]);
export const rentalVehicleStatus = pgEnum("rental_vehicle_status", [
  "available",
  "in_use",
  "maintenance",
]);
export const rentalStatus = pgEnum("rental_status", ["active", "completed", "cancelled"]);
export const orgRole = pgEnum("org_role", ["owner", "admin", "member"]);

/* ---------- users ---------- */
export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }),
    phone: varchar("phone", { length: 20 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: varchar("full_name", { length: 120 }).notNull(),
    role: userRole("role").notNull().default("passenger"),
    gender: genderEnum("gender").notNull().default("unspecified"),
    profilePhotoUrl: text("profile_photo_url"),
    isPhoneVerified: boolean("is_phone_verified").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    phoneIdx: uniqueIndex("users_phone_idx").on(t.phone),
    emailIdx: uniqueIndex("users_email_idx").on(t.email),
  }),
);

/* ---------- driver profiles ---------- */
export const driverProfiles = pgTable(
  "driver_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    licenseNumber: varchar("license_number", { length: 60 }),
    licenseVerified: verifyStatus("license_verified").notNull().default("pending"),
    backgroundCheck: verifyStatus("background_check").notNull().default("pending"),
    faceVerified: boolean("face_verified").notNull().default(false),
    isFemaleSafetyDriver: boolean("is_female_safety_driver").notNull().default(false),
    rating: numeric("rating", { precision: 3, scale: 2 }).notNull().default("5.00"),
    totalTrips: integer("total_trips").notNull().default(0),
    isOnline: boolean("is_online").notNull().default(false),
    currentLat: doublePrecision("current_lat"),
    currentLng: doublePrecision("current_lng"),
    headingTo: varchar("heading_to", { length: 120 }),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  },
  (t) => ({
    onlineIdx: index("driver_online_idx").on(t.isOnline),
  }),
);

/* ---------- vehicles ---------- */
export const vehicles = pgTable("vehicles", {
  id: uuid("id").primaryKey().defaultRandom(),
  driverId: uuid("driver_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: vehicleType("type").notNull(),
  make: varchar("make", { length: 60 }),
  model: varchar("model", { length: 60 }),
  color: varchar("color", { length: 30 }),
  plateNumber: varchar("plate_number", { length: 20 }).notNull(),
  capacity: integer("capacity").notNull().default(4),
  documentsVerified: verifyStatus("documents_verified").notNull().default("pending"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- rides ---------- */
export const rides = pgTable(
  "rides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    passengerId: uuid("passenger_id")
      .notNull()
      .references(() => users.id),
    driverId: uuid("driver_id").references(() => users.id),
    vehicleId: uuid("vehicle_id").references(() => vehicles.id),
    transportType: vehicleType("transport_type").notNull(),
    status: rideStatus("status").notNull().default("requested"),
    safetyMode: boolean("safety_mode").notNull().default(false),

    pickupLat: doublePrecision("pickup_lat").notNull(),
    pickupLng: doublePrecision("pickup_lng").notNull(),
    pickupAddress: text("pickup_address").notNull(),
    dropoffLat: doublePrecision("dropoff_lat").notNull(),
    dropoffLng: doublePrecision("dropoff_lng").notNull(),
    dropoffAddress: text("dropoff_address").notNull(),

    distanceKm: numeric("distance_km", { precision: 8, scale: 2 }),
    suggestedFare: numeric("suggested_fare", { precision: 10, scale: 2 }),
    passengerOffer: numeric("passenger_offer", { precision: 10, scale: 2 }),
    finalFare: numeric("final_fare", { precision: 10, scale: 2 }),
    currency: varchar("currency", { length: 3 }).notNull().default("GHS"),

    requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    /** Set when the ride is billed to a corporate account (spec §13). */
    orgId: uuid("org_id").references(() => organizations.id),
  },
  (t) => ({
    passengerIdx: index("rides_passenger_idx").on(t.passengerId),
    driverIdx: index("rides_driver_idx").on(t.driverId),
    statusIdx: index("rides_status_idx").on(t.status),
  }),
);

/* ---------- ride bids (inDrive-style) ---------- */
export const rideBids = pgTable(
  "ride_bids",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    rideId: uuid("ride_id")
      .notNull()
      .references(() => rides.id, { onDelete: "cascade" }),
    driverId: uuid("driver_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    etaMinutes: integer("eta_minutes"),
    status: bidStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    rideIdx: index("bids_ride_idx").on(t.rideId),
  }),
);

/* ---------- ratings ---------- */
export const ratings = pgTable("ratings", {
  id: uuid("id").primaryKey().defaultRandom(),
  rideId: uuid("ride_id")
    .notNull()
    .references(() => rides.id, { onDelete: "cascade" }),
  raterId: uuid("rater_id")
    .notNull()
    .references(() => users.id),
  rateeId: uuid("ratee_id")
    .notNull()
    .references(() => users.id),
  score: integer("score").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- payments ---------- */
export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  rideId: uuid("ride_id").references(() => rides.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull().default("GHS"),
  method: payMethod("method").notNull(),
  status: payStatus("status").notNull().default("pending"),
  providerReference: varchar("provider_reference", { length: 120 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- wallets ---------- */
export const wallets = pgTable("wallets", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  balance: numeric("balance", { precision: 12, scale: 2 }).notNull().default("0.00"),
  currency: varchar("currency", { length: 3 }).notNull().default("GHS"),
});

export const walletTxns = pgTable("wallet_txns", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  type: txnType("type").notNull(),
  reference: varchar("reference", { length: 120 }),
  balanceAfter: numeric("balance_after", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- deliveries (parcel + grocery) ---------- */
export const deliveries = pgTable("deliveries", {
  id: uuid("id").primaryKey().defaultRandom(),
  senderId: uuid("sender_id")
    .notNull()
    .references(() => users.id),
  driverId: uuid("driver_id").references(() => users.id),
  category: varchar("category", { length: 40 }).notNull(),
  status: deliveryStatus("status").notNull().default("requested"),
  pickupLat: doublePrecision("pickup_lat").notNull(),
  pickupLng: doublePrecision("pickup_lng").notNull(),
  pickupAddress: text("pickup_address").notNull(),
  dropoffLat: doublePrecision("dropoff_lat").notNull(),
  dropoffLng: doublePrecision("dropoff_lng").notNull(),
  dropoffAddress: text("dropoff_address").notNull(),
  receiverName: varchar("receiver_name", { length: 120 }),
  receiverPhone: varchar("receiver_phone", { length: 20 }),
  confirmationCode: varchar("confirmation_code", { length: 8 }),
  fare: numeric("fare", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- safety ---------- */
export const trustedContacts = pgTable("trusted_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  relationship: varchar("relationship", { length: 40 }),
});

export const safetyEvents = pgTable("safety_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  rideId: uuid("ride_id").references(() => rides.id),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  type: varchar("type", { length: 40 }).notNull(),
  lat: doublePrecision("lat"),
  lng: doublePrecision("lng"),
  metadata: jsonb("metadata"),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- driver subscriptions (revenue model) ---------- */
export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").primaryKey().defaultRandom(),
  driverId: uuid("driver_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  plan: varchar("plan", { length: 40 }).notNull(),
  status: subStatus("status").notNull().default("active"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  endDate: timestamp("end_date", { withTimezone: true }),
});

/* ---------- micromobility rentals (bike/scooter, pay-per-minute) ---------- */
export const rentalVehicles = pgTable(
  "rental_vehicles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: rentalVehicleType("type").notNull(),
    /** Code printed on the QR sticker; scanned to unlock. */
    code: varchar("code", { length: 20 }).notNull(),
    status: rentalVehicleStatus("status").notNull().default("available"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    batteryLevel: integer("battery_level"),
    /** Price per minute in GHS. */
    pricePerMinute: numeric("price_per_minute", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    codeIdx: uniqueIndex("rental_vehicle_code_idx").on(t.code),
    statusIdx: index("rental_vehicle_status_idx").on(t.status),
  }),
);

export const rentals = pgTable("rentals", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  vehicleId: uuid("vehicle_id")
    .notNull()
    .references(() => rentalVehicles.id),
  status: rentalStatus("status").notNull().default("active"),
  startLat: doublePrecision("start_lat"),
  startLng: doublePrecision("start_lng"),
  endLat: doublePrecision("end_lat"),
  endLng: doublePrecision("end_lng"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  minutes: integer("minutes"),
  /** Price-per-minute snapshot at unlock time, so later price changes don't alter past trips. */
  ratePerMinute: numeric("rate_per_minute", { precision: 10, scale: 2 }).notNull(),
  cost: numeric("cost", { precision: 10, scale: 2 }),
});

/* ---------- public transit (bus routes for the journey planner) ---------- */
export const busRoutes = pgTable(
  "bus_routes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: varchar("code", { length: 20 }).notNull(),
    name: varchar("name", { length: 140 }).notNull(),
    /** Flat fare in GHS for the whole route. */
    fare: numeric("fare", { precision: 10, scale: 2 }).notNull(),
    color: varchar("color", { length: 20 }),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => ({
    codeIdx: uniqueIndex("bus_route_code_idx").on(t.code),
  }),
);

export const busStops = pgTable(
  "bus_stops",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    routeId: uuid("route_id")
      .notNull()
      .references(() => busRoutes.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 140 }).notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    /** Order of the stop along the route, starting at 0. */
    sequence: integer("sequence").notNull(),
  },
  (t) => ({
    routeIdx: index("bus_stop_route_idx").on(t.routeId),
  }),
);

/* ---------- corporate / business accounts ---------- */
export const organizations = pgTable("organizations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 140 }).notNull(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  billingEmail: varchar("billing_email", { length: 160 }),
  /** Optional monthly spend cap in GHS. */
  monthlyBudget: numeric("monthly_budget", { precision: 12, scale: 2 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orgMembers = pgTable(
  "org_members",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: orgRole("role").notNull().default("member"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    memberIdx: uniqueIndex("org_member_unique_idx").on(t.orgId, t.userId),
  }),
);

/* ---------- notifications ---------- */
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 140 }).notNull(),
  body: text("body"),
  type: varchar("type", { length: 40 }),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ---------- refresh tokens (hashed, rotating — spec §9) ---------- */
export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("refresh_tokens_user_idx").on(t.userId),
    hashIdx: index("refresh_tokens_hash_idx").on(t.tokenHash),
  }),
);

/* ---------- otp codes (phone verification — spec §9) ---------- */
export const otpCodes = pgTable(
  "otp_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phone: varchar("phone", { length: 20 }).notNull(),
    codeHash: varchar("code_hash", { length: 128 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    phoneIdx: index("otp_codes_phone_idx").on(t.phone),
  }),
);

/* ---------- relations ---------- */
export const usersRelations = relations(users, ({ one, many }) => ({
  driverProfile: one(driverProfiles, {
    fields: [users.id],
    references: [driverProfiles.userId],
  }),
  wallet: one(wallets, { fields: [users.id], references: [wallets.userId] }),
  ridesAsPassenger: many(rides),
}));

export const driverProfilesRelations = relations(driverProfiles, ({ one, many }) => ({
  user: one(users, { fields: [driverProfiles.userId], references: [users.id] }),
  vehicles: many(vehicles),
}));

export const vehiclesRelations = relations(vehicles, ({ one }) => ({
  driver: one(users, { fields: [vehicles.driverId], references: [users.id] }),
}));

export const ridesRelations = relations(rides, ({ one, many }) => ({
  passenger: one(users, { fields: [rides.passengerId], references: [users.id] }),
  driver: one(users, { fields: [rides.driverId], references: [users.id] }),
  vehicle: one(vehicles, { fields: [rides.vehicleId], references: [vehicles.id] }),
  organization: one(organizations, { fields: [rides.orgId], references: [organizations.id] }),
  bids: many(rideBids),
}));

export const rideBidsRelations = relations(rideBids, ({ one }) => ({
  ride: one(rides, { fields: [rideBids.rideId], references: [rides.id] }),
  driver: one(users, { fields: [rideBids.driverId], references: [users.id] }),
}));

export const deliveriesRelations = relations(deliveries, ({ one }) => ({
  sender: one(users, { fields: [deliveries.senderId], references: [users.id] }),
  driver: one(users, { fields: [deliveries.driverId], references: [users.id] }),
}));

export const rentalVehiclesRelations = relations(rentalVehicles, ({ many }) => ({
  rentals: many(rentals),
}));

export const rentalsRelations = relations(rentals, ({ one }) => ({
  user: one(users, { fields: [rentals.userId], references: [users.id] }),
  vehicle: one(rentalVehicles, { fields: [rentals.vehicleId], references: [rentalVehicles.id] }),
}));

export const busRoutesRelations = relations(busRoutes, ({ many }) => ({
  stops: many(busStops),
}));

export const busStopsRelations = relations(busStops, ({ one }) => ({
  route: one(busRoutes, { fields: [busStops.routeId], references: [busRoutes.id] }),
}));

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  owner: one(users, { fields: [organizations.ownerId], references: [users.id] }),
  members: many(orgMembers),
}));

export const orgMembersRelations = relations(orgMembers, ({ one }) => ({
  organization: one(organizations, { fields: [orgMembers.orgId], references: [organizations.id] }),
  user: one(users, { fields: [orgMembers.userId], references: [users.id] }),
}));
