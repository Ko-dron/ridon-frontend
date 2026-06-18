import "dotenv/config";
import bcrypt from "bcryptjs";
import { db } from "./client.js";
import {
  users,
  driverProfiles,
  vehicles,
  wallets,
  rides,
} from "./schema.js";

/**
 * Seed demo data: passengers, verified drivers (incl. female-safety drivers)
 * with vehicles, a sample ride, and an admin. Idempotent-ish: clears core
 * tables first so re-running yields a clean, clickable demo.
 */
async function main() {
  console.log("🌱 Seeding Ridon demo data...");

  const passwordHash = await bcrypt.hash("Password123!", 12);

  // Clear in FK-safe order.
  await db.delete(rides);
  await db.delete(vehicles);
  await db.delete(driverProfiles);
  await db.delete(wallets);
  await db.delete(users);

  // --- Admin ---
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

  // --- Passengers ---
  const passengerRows = await db
    .insert(users)
    .values([
      {
        fullName: "Kwame Boateng",
        phone: "+233200000010",
        email: "kwame@example.com",
        passwordHash,
        role: "passenger",
        gender: "male",
        isPhoneVerified: true,
      },
      {
        fullName: "Akosua Owusu",
        phone: "+233200000011",
        email: "akosua@example.com",
        passwordHash,
        role: "passenger",
        gender: "female",
        isPhoneVerified: true,
      },
    ])
    .returning();

  // --- Drivers ---
  const driverRows = await db
    .insert(users)
    .values([
      {
        fullName: "Yaw Darko",
        phone: "+233200000020",
        email: "yaw@example.com",
        passwordHash,
        role: "driver",
        gender: "male",
        isPhoneVerified: true,
      },
      {
        fullName: "Esi Asante",
        phone: "+233200000021",
        email: "esi@example.com",
        passwordHash,
        role: "driver",
        gender: "female",
        isPhoneVerified: true,
      },
    ])
    .returning();

  const [maleDriver, femaleDriver] = driverRows;

  // Kumasi city centre coords as a base.
  await db.insert(driverProfiles).values([
    {
      userId: maleDriver!.id,
      licenseNumber: "GH-DRV-1001",
      licenseVerified: "approved",
      backgroundCheck: "approved",
      faceVerified: true,
      isFemaleSafetyDriver: false,
      rating: "4.85",
      totalTrips: 320,
      isOnline: true,
      currentLat: 6.6885,
      currentLng: -1.6244,
    },
    {
      userId: femaleDriver!.id,
      licenseNumber: "GH-DRV-1002",
      licenseVerified: "approved",
      backgroundCheck: "approved",
      faceVerified: true,
      isFemaleSafetyDriver: true,
      rating: "4.95",
      totalTrips: 512,
      isOnline: true,
      currentLat: 6.6912,
      currentLng: -1.618,
    },
  ]);

  await db.insert(vehicles).values([
    {
      driverId: maleDriver!.id,
      type: "car_economy",
      make: "Toyota",
      model: "Vitz",
      color: "Silver",
      plateNumber: "AS-1234-21",
      capacity: 4,
      documentsVerified: "approved",
    },
    {
      driverId: femaleDriver!.id,
      type: "car_comfort",
      make: "Hyundai",
      model: "Elantra",
      color: "White",
      plateNumber: "GR-5678-22",
      capacity: 4,
      documentsVerified: "approved",
    },
  ]);

  // Wallets for everyone.
  await db.insert(wallets).values(
    [admin!, ...passengerRows, ...driverRows].map((u) => ({
      userId: u.id,
      balance: "50.00",
    })),
  );

  // A completed sample ride (Kumasi → KNUST).
  await db.insert(rides).values({
    passengerId: passengerRows[0]!.id,
    driverId: maleDriver!.id,
    transportType: "car_economy",
    status: "completed",
    pickupLat: 6.6885,
    pickupLng: -1.6244,
    pickupAddress: "Kejetia, Kumasi",
    dropoffLat: 6.6745,
    dropoffLng: -1.5716,
    dropoffAddress: "KNUST Campus, Kumasi",
    distanceKm: "7.20",
    suggestedFare: "28.00",
    finalFare: "28.00",
  });

  console.log("✅ Seed complete.");
  console.log("   Demo login (all users): password 'Password123!'");
  console.log("   Admin phone: +233200000001");
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
