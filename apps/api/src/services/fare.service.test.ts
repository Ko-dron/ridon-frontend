import { describe, expect, it } from "vitest";
import { calculateFare, estimateDurationMin } from "./fare.service.js";

describe("calculateFare", () => {
  it("applies base + per-km + per-min for an economy car", () => {
    const q = calculateFare({ transportType: "car_economy", distanceKm: 10, durationMin: 25 });
    // 5 + 2.2*10 + 0.3*25 = 5 + 22 + 7.5 = 34.5
    expect(q.suggestedFare).toBe(34.5);
    expect(q.currency).toBe("GHS");
    expect(q.surgeMultiplier).toBe(1);
  });

  it("never charges below the per-vehicle minimum", () => {
    const q = calculateFare({ transportType: "motorcycle", distanceKm: 0.2, durationMin: 1 });
    expect(q.suggestedFare).toBe(5); // motorcycle minimum
  });

  it("scales the fare by the surge multiplier", () => {
    const q = calculateFare({
      transportType: "car_economy",
      distanceKm: 10,
      durationMin: 25,
      surge: () => 1.5,
    });
    expect(q.suggestedFare).toBe(51.75); // 34.5 * 1.5
  });

  it("estimates duration from distance when not supplied", () => {
    expect(estimateDurationMin("car_economy", 24)).toBe(60); // 24km @ 24km/h
  });
});
