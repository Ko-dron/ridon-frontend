import { describe, expect, it } from "vitest";
import { rankDrivers, type CandidateDriver } from "./matching.service.js";

const pickup = { lat: 6.6885, lng: -1.6244 }; // Kumasi
const near: CandidateDriver = {
  driverId: "near",
  lat: 6.69,
  lng: -1.625,
  rating: 4.8,
  vehicleType: "car_economy",
  isFemaleSafetyDriver: false,
};
const far: CandidateDriver = {
  driverId: "far",
  lat: 6.8,
  lng: -1.5,
  rating: 5,
  vehicleType: "car_economy",
  isFemaleSafetyDriver: false,
};
const female: CandidateDriver = { ...near, driverId: "female", isFemaleSafetyDriver: true };

describe("rankDrivers", () => {
  it("ranks closer drivers above distant ones", () => {
    const ranked = rankDrivers(pickup, [far, near], { transportType: "car_economy" });
    expect(ranked[0]?.driverId).toBe("near");
  });

  it("excludes drivers beyond the search radius", () => {
    const ranked = rankDrivers(pickup, [far], { transportType: "car_economy", radiusKm: 2 });
    expect(ranked).toHaveLength(0);
  });

  it("only returns female-verified drivers in Safety Mode", () => {
    const ranked = rankDrivers(pickup, [near, female], {
      transportType: "car_economy",
      safetyMode: true,
    });
    expect(ranked.map((d) => d.driverId)).toEqual(["female"]);
  });

  it("honours the result limit", () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ ...near, driverId: `d${i}` }));
    expect(rankDrivers(pickup, many, { transportType: "car_economy", limit: 5 })).toHaveLength(5);
  });
});
