import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import type { PaystackProvider as PaystackProviderType } from "./payment.service.js";

const WEBHOOK_SECRET = "whsec_test_123";
let provider: PaystackProviderType;

function sign(body: Buffer) {
  return createHmac("sha512", WEBHOOK_SECRET).update(body).digest("hex");
}

beforeAll(async () => {
  // env.ts validates process.env at import time; set required vars first, then
  // dynamically import the module (same pattern as jwt.test).
  process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/test";
  process.env.JWT_ACCESS_SECRET = "test-access-secret-0123456789";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-0123456789";
  const { PaystackProvider } = await import("./payment.service.js");
  provider = new PaystackProvider("sk_test", WEBHOOK_SECRET);
});

describe("PaystackProvider.verifySignature", () => {
  const body = Buffer.from(JSON.stringify({ event: "charge.success", data: { reference: "r1" } }));

  it("accepts a correctly signed body", () => {
    expect(provider.verifySignature(body, sign(body))).toBe(true);
  });

  it("rejects a tampered body", () => {
    const tampered = Buffer.from(JSON.stringify({ event: "charge.success", data: { reference: "r2" } }));
    expect(provider.verifySignature(tampered, sign(body))).toBe(false);
  });

  it("rejects a missing signature", () => {
    expect(provider.verifySignature(body, undefined)).toBe(false);
  });

  it("rejects a signature made with the wrong secret", () => {
    const wrong = createHmac("sha512", "other_secret").update(body).digest("hex");
    expect(provider.verifySignature(body, wrong)).toBe(false);
  });
});
