import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./client.js";
import {
  users,
  driverProfiles,
  vehicles,
  wallets,
  rides,
  ratings,
  trustedContacts,
  rentalVehicles,
  busRoutes,
  busStops,
} from "./schema.js";

type VehicleType = (typeof vehicles.$inferInsert)["type"];

/**
 * Seed demo data: passengers, verified drivers (incl. female-safety drivers)
 * across Kumasi + Accra with vehicles + live locations, sample rides, ratings,
 * and an admin. Clears core tables first so re-running yields a clean,
 * clickable demo. All accounts share the password below.
 */

const PASSWORD = "Password123!";

interface DriverSeed {
  fullName: string;
  phone: string;
  email: string;
  gender: "male" | "female";
  vehicle: { type: VehicleType; make: string; model: string; color: string; plate: string };
  femaleSafety: boolean;
  rating: string;
  trips: number;
  online: boolean;
  lat: number;
  lng: number;
}

const DRIVERS: DriverSeed[] = [
  // --- Kumasi ---
  { fullName: "Yaw Darko", phone: "+233200000020", email: "yaw@example.com", gender: "male", vehicle: { type: "car_economy", make: "Toyota", model: "Vitz", color: "Silver", plate: "AS-1234-21" }, femaleSafety: false, rating: "4.85", trips: 320, online: true, lat: 6.6885, lng: -1.6244 },
  { fullName: "Esi Asante", phone: "+233200000021", email: "esi@example.com", gender: "female", vehicle: { type: "car_comfort", make: "Hyundai", model: "Elantra", color: "White", plate: "GR-5678-22" }, femaleSafety: true, rating: "4.95", trips: 512, online: true, lat: 6.6912, lng: -1.618 },
  { fullName: "Kofi Mensah", phone: "+233200000022", email: "kofi@example.com", gender: "male", vehicle: { type: "motorcycle", make: "Honda", model: "CG125", color: "Red", plate: "M-2210-23" }, femaleSafety: false, rating: "4.6", trips: 140, online: true, lat: 6.6989, lng: -1.6228 },
  { fullName: "Adwoa Sarpong", phone: "+233200000023", email: "adwoa@example.com", gender: "female", vehicle: { type: "car_economy", make: "Kia", model: "Picanto", color: "Blue", plate: "AS-9087-22" }, femaleSafety: true, rating: "4.9", trips: 268, online: true, lat: 6.685, lng: -1.62 },
  // --- Accra ---
  { fullName: "Kojo Annan", phone: "+233200000024", email: "kojo@example.com", gender: "male", vehicle: { type: "car_premium", make: "Mercedes", model: "C200", color: "Black", plate: "GE-4411-23" }, femaleSafety: false, rating: "4.8", trips: 410, online: true, lat: 5.5573, lng: -0.182 },
  { fullName: "Abena Nkrumah", phone: "+233200000025", email: "abena@example.com", gender: "female", vehicle: { type: "car_economy", make: "Suzuki", model: "Alto", color: "Grey", plate: "GW-3322-22" }, femaleSafety: true, rating: "4.97", trips: 631, online: true, lat: 5.5709, lng: -0.2074 },
  { fullName: "Yaw Ofori", phone: "+233200000026", email: "ofori@example.com", gender: "male", vehicle: { type: "scooter", make: "Yamaha", model: "Aerox", color: "Cyan", plate: "M-7788-23" }, femaleSafety: false, rating: "4.5", trips: 88, online: false, lat: 5.6037, lng: -0.1719 },
];

async function main() {
  console.log("🌱 Seeding Ridon demo data...");
  const passwordHash = await bcrypt.hash(PASSWORD, 12);

  // Clear in FK-safe order.
  await db.delete(ratings);
  await db.delete(rides);
  await db.delete(trustedContacts);
  await db.delete(vehicles);
  await db.delete(driverProfiles);
  await db.delete(wallets);
  await db.delete(users);

  const [admin] = await db
    .insert(users)
    .values({
      fullName: "Ama Mensah",
      phone: "+233200000001",
      email: "admin@ridon.app",
      passwordHash,
      role: "admin",
      gender: "female",
      isPhoneVerified: true,
    })
    .returning();

  const passengerRows = await db
    .insert(users)
    .values([
      { fullName: "Kwame Boateng", phone: "+233200000010", email: "kwame@example.com", passwordHash, role: "passenger", gender: "male", isPhoneVerified: true },
      { fullName: "Akosua Owusu", phone: "+233200000011", email: "akosua@example.com", passwordHash, role: "passenger", gender: "female", isPhoneVerified: true },
      { fullName: "Yaa Asantewaa", phone: "+233200000012", email: "yaa@example.com", passwordHash, role: "passenger", gender: "female", isPhoneVerified: true },
    ])
    .returning();

  const driverRows = await db
    .insert(users)
    .values(
      DRIVERS.map((d) => ({
        fullName: d.fullName,
        phone: d.phone,
        email: d.email,
        passwordHash,
        role: "driver" as const,
        gender: d.gender,
        isPhoneVerified: true,
      })),
    )
    .returning();

  // Map seed → inserted user id by phone.
  const idByPhone = new Map(driverRows.map((u) => [u.phone, u.id]));

  await db.insert(driverProfiles).values(
    DRIVERS.map((d) => ({
      userId: idByPhone.get(d.phone)!,
      licenseNumber: `GH-DRV-${d.phone.slice(-4)}`,
      licenseVerified: "approved" as const,
      backgroundCheck: "approved" as const,
      faceVerified: true,
      isFemaleSafetyDriver: d.femaleSafety,
      rating: d.rating,
      totalTrips: d.trips,
      isOnline: d.online,
      currentLat: d.lat,
      currentLng: d.lng,
      lastSeenAt: new Date(),
    })),
  );

  await db.insert(vehicles).values(
    DRIVERS.map((d) => ({
      driverId: idByPhone.get(d.phone)!,
      type: d.vehicle.type,
      make: d.vehicle.make,
      model: d.vehicle.model,
      color: d.vehicle.color,
      plateNumber: d.vehicle.plate,
      capacity: d.vehicle.type === "motorcycle" || d.vehicle.type === "scooter" ? 1 : 4,
      documentsVerified: "approved" as const,
    })),
  );

  await db.insert(wallets).values(
    [admin!, ...passengerRows, ...driverRows].map((u) => ({ userId: u.id, balance: "50.00" })),
  );

  // Trusted contact for a passenger (Safety Mode demo).
  await db.insert(trustedContacts).values({
    userId: passengerRows[1]!.id,
    name: "Akua Owusu",
    phone: "+233200000099",
    relationship: "Sister",
  });

  // Sample completed rides (drive earnings + admin metrics).
  const yaw = idByPhone.get("+233200000020")!;
  const kofi = idByPhone.get("+233200000022")!;
  const kojo = idByPhone.get("+233200000024")!;
  const completed = await db
    .insert(rides)
    .values([
      { passengerId: passengerRows[0]!.id, driverId: yaw, transportType: "car_economy", status: "completed", pickupLat: 6.6989, pickupLng: -1.6228, pickupAddress: "Kejetia, Kumasi", dropoffLat: 6.6745, dropoffLng: -1.5716, dropoffAddress: "KNUST Campus, Kumasi", distanceKm: "7.20", suggestedFare: "28.00", finalFare: "28.00", completedAt: new Date() },
      { passengerId: passengerRows[2]!.id, driverId: kofi, transportType: "motorcycle", status: "completed", pickupLat: 6.6906, pickupLng: -1.6166, pickupAddress: "Adum, Kumasi", dropoffLat: 6.6989, dropoffLng: -1.6228, dropoffAddress: "Kejetia, Kumasi", distanceKm: "2.10", suggestedFare: "6.50", finalFare: "6.50", completedAt: new Date() },
      { passengerId: passengerRows[1]!.id, driverId: kojo, transportType: "car_premium", status: "completed", pickupLat: 5.5573, pickupLng: -0.182, pickupAddress: "Osu, Accra", dropoffLat: 5.5709, dropoffLng: -0.2074, dropoffAddress: "Circle, Accra", distanceKm: "5.40", suggestedFare: "42.00", finalFare: "40.00", completedAt: new Date() },
    ])
    .returning();

  // A cancelled ride + ratings on completed trips.
  await db.insert(rides).values({
    passengerId: passengerRows[0]!.id,
    transportType: "car_economy",
    status: "cancelled",
    pickupLat: 6.6885,
    pickupLng: -1.6244,
    pickupAddress: "Adum, Kumasi",
    dropoffLat: 6.7146,
    dropoffLng: -1.5907,
    dropoffAddress: "Kumasi Airport",
    distanceKm: "9.10",
    suggestedFare: "32.00",
    cancelledAt: new Date(),
    cancelReason: "Changed plans",
  });

  await db.insert(ratings).values([
    { rideId: completed[0]!.id, raterId: passengerRows[0]!.id, rateeId: yaw, score: 5, comment: "Smooth ride!" },
    { rideId: completed[2]!.id, raterId: passengerRows[1]!.id, rateeId: kojo, score: 4, comment: "Comfortable." },
  ]);

  // Micromobility: scattered bikes/scooters around KNUST + Accra for QR-unlock demo.
  await db.delete(rentalVehicles);
  await db.insert(rentalVehicles).values([
    { type: "bike", code: "RIDON-B01", lat: 6.6745, lng: -1.5716, batteryLevel: null, pricePerMinute: "0.30" },
    { type: "scooter", code: "RIDON-S01", lat: 6.6790, lng: -1.5690, batteryLevel: 88, pricePerMinute: "0.50" },
    { type: "ebike", code: "RIDON-E01", lat: 6.6712, lng: -1.5742, batteryLevel: 64, pricePerMinute: "0.60" },
    { type: "scooter", code: "RIDON-S02", lat: 5.6037, lng: -0.1870, batteryLevel: 92, pricePerMinute: "0.50" },
    { type: "bike", code: "RIDON-B02", lat: 5.6108, lng: -0.1830, batteryLevel: null, pricePerMinute: "0.30" },
  ]);

  // Public transit: two demo bus routes (Kumasi + Accra) for the journey planner.
  await db.delete(busStops);
  await db.delete(busRoutes);
  const [kumasiRoute, accraRoute] = await db
    .insert(busRoutes)
    .values([
      { code: "K1", name: "KNUST – Kejetia", fare: "3.00", color: "#16a34a" },
      { code: "A1", name: "Circle – Madina", fare: "4.50", color: "#2563eb" },
    ])
    .returning();
  await db.insert(busStops).values([
    { routeId: kumasiRoute!.id, name: "KNUST Main Gate", lat: 6.6745, lng: -1.5716, sequence: 0 },
    { routeId: kumasiRoute!.id, name: "Tech Junction", lat: 6.6835, lng: -1.5800, sequence: 1 },
    { routeId: kumasiRoute!.id, name: "Stadium", lat: 6.6900, lng: -1.6050, sequence: 2 },
    { routeId: kumasiRoute!.id, name: "Kejetia Terminal", lat: 6.6960, lng: -1.6160, sequence: 3 },
    { routeId: accraRoute!.id, name: "Kwame Nkrumah Circle", lat: 5.5710, lng: -0.2090, sequence: 0 },
    { routeId: accraRoute!.id, name: "37 Station", lat: 5.5840, lng: -0.1860, sequence: 1 },
    { routeId: accraRoute!.id, name: "Legon", lat: 5.6500, lng: -0.1870, sequence: 2 },
    { routeId: accraRoute!.id, name: "Madina Terminal", lat: 5.6680, lng: -0.1660, sequence: 3 },
  ]);

  console.log("✅ Seed complete.");
  console.log(`   ${driverRows.length} drivers · ${passengerRows.length} passengers · 1 admin`);
  console.log(`   Demo login (all users): password '${PASSWORD}'`);
  console.log("   Passenger: +233200000010 · Driver: +233200000020 · Admin: +233200000001");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
