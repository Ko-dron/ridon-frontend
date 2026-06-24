import { describe, expect, it } from "vitest";
import { demandPredictor, fraudDetector, routeOptimizer } from "./ai.service.js";

const adum = { lat: 6.6906, lng: -1.6166 }; // a known hotspot
const remote = { lat: 7.5, lng: -1.0 }; // far from any hotspot

describe("demandPredictor", () => {
  it("keeps demand and surge within bounds", () => {
    const p = demandPredictor.predict({ ...adum, at: new Date("2026-06-18T18:00:00") });
    expect(p.level).toBeGreaterThanOrEqual(0);
    expect(p.level).toBeLessThanOrEqual(1);
    expect(p.surgeMultiplier).toBeGreaterThanOrEqual(1);
    expect(p.surgeMultiplier).toBeLessThanOrEqual(1.5);
  });

  it("predicts higher demand at a hotspot than in a remote area", () => {
    const at = new Date("2026-06-18T18:00:00"); // evening rush, held constant
    const hot = demandPredictor.predict({ ...adum, at });
    const cold = demandPredictor.predict({ ...remote, at });
    expect(hot.level).toBeGreaterThan(cold.level);
  });
});

describe("routeOptimizer", () => {
  it("keeps the origin first and orders the rest by proximity", () => {
    const stops = [
      { lat: 6.67, lng: -1.57, address: "origin" },
      { lat: 6.9, lng: -1.5, address: "far" },
      { lat: 6.675, lng: -1.572, address: "near" },
    ];
    const result = routeOptimizer.optimize(stops);
    expect(result.order[0]).toBe(0);
    expect(result.orderedStops[1]?.address).toBe("near");
    expect(result.totalKm).toBeGreaterThan(0);
  });
});

describe("fraudDetector", () => {
  it("scores a clean account as low risk", () => {
    expect(fraudDetector.score({}).level).toBe("low");
  });

  it("flags a brand-new account with payment failures as higher risk", () => {
    const a = fraudDetector.score({ accountAgeDays: 0, paymentFailures: 5, locationMismatch: true });
    expect(a.score).toBeGreaterThan(0.3);
    expect(a.reasons.length).toBeGreaterThan(0);
  });
});
