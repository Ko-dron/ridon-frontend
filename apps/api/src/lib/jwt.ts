import jwt from "jsonwebtoken";
import { createHash, randomBytes } from "node:crypto";
import { env } from "../env.js";
import type { UserRole } from "@ridon/shared";

export interface AccessTokenPayload {
  sub: string; // user id
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"],
  });
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export interface ShareTokenPayload {
  rideId: string;
  kind: "trip_share";
}

/** Short-lived signed token backing the read-only public trip-share page (spec §9). */
export function signShareToken(rideId: string): string {
  return jwt.sign({ rideId, kind: "trip_share" }, env.JWT_ACCESS_SECRET, { expiresIn: "2h" });
}

export function verifyShareToken(token: string): ShareTokenPayload {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as ShareTokenPayload;
  if (payload.kind !== "trip_share") throw new Error("not a share token");
  return payload;
}

/**
 * Refresh tokens are opaque random strings. We store only their SHA-256 hash
 * (spec §9: refresh tokens stored hashed, rotating). The raw value goes to the
 * client; the hash lets us look it up + revoke without keeping the secret.
 */
export function generateRefreshToken(): { raw: string; hash: string } {
  const raw = randomBytes(48).toString("base64url");
  return { raw, hash: hashToken(raw) };
}

export function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}
