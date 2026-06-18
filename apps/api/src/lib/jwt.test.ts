import { describe, expect, it, beforeAll } from "vitest";

beforeAll(() => {
  process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/test";
  process.env.JWT_ACCESS_SECRET = "test-access-secret-0123456789";
  process.env.JWT_REFRESH_SECRET = "test-refresh-secret-0123456789";
});

describe("jwt", () => {
  it("signs and verifies an access token round-trip", async () => {
    const { signAccessToken, verifyAccessToken } = await import("./jwt.js");
    const token = signAccessToken({ sub: "user-1", role: "passenger" });
    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("user-1");
    expect(payload.role).toBe("passenger");
  });

  it("generates distinct refresh tokens with stable hashes", async () => {
    const { generateRefreshToken, hashToken } = await import("./jwt.js");
    const a = generateRefreshToken();
    const b = generateRefreshToken();
    expect(a.raw).not.toBe(b.raw);
    expect(hashToken(a.raw)).toBe(a.hash);
  });
});
