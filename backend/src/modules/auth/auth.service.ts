import { createHash } from "node:crypto";
import type {
  AuthResponse,
  LoginInput,
  OtpVerifyInput,
  PublicUser,
  RegisterInput,
} from "@ridon/shared";
import { env } from "../../env.js";
import { conflict, unauthorized } from "../../lib/errors.js";
import { hashPassword, verifyPassword } from "../../lib/password.js";
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
} from "../../lib/jwt.js";
import { sms } from "../../sms/index.js";
import { logger } from "../../config/logger.js";
import { authRepository, type UserRow } from "./auth.repository.js";

function toPublicUser(u: UserRow): PublicUser {
  return {
    id: u.id,
    fullName: u.fullName,
    phone: u.phone,
    email: u.email,
    role: u.role,
    gender: u.gender,
    profilePhotoUrl: u.profilePhotoUrl,
    isPhoneVerified: u.isPhoneVerified,
    createdAt: u.createdAt.toISOString(),
  };
}

async function issueTokens(user: UserRow): Promise<AuthResponse> {
  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const { raw, hash } = generateRefreshToken();
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  await authRepository.storeRefreshToken(user.id, hash, expiresAt);
  return { user: toPublicUser(user), accessToken, refreshToken: raw };
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await authRepository.findByPhone(input.phone);
    if (existing) throw conflict("An account with this phone already exists");
    if (input.email) {
      const byEmail = await authRepository.findByEmail(input.email);
      if (byEmail) throw conflict("An account with this email already exists");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      passwordHash,
      role: input.role,
      gender: input.gender,
    });
    return issueTokens(user);
  },

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await authRepository.findByIdentifier(input.identifier);
    if (!user || !user.isActive) throw unauthorized("Invalid credentials");
    const ok = await verifyPassword(input.password, user.passwordHash);
    if (!ok) throw unauthorized("Invalid credentials");
    return issueTokens(user);
  },

  /** Rotating refresh: revoke the presented token, issue a fresh pair. */
  async refresh(rawToken: string): Promise<AuthResponse> {
    const hash = hashToken(rawToken);
    const stored = await authRepository.findValidRefreshToken(hash);
    if (!stored) throw unauthorized("Invalid or expired refresh token");
    await authRepository.revokeRefreshToken(hash);
    const user = await authRepository.findById(stored.userId);
    if (!user || !user.isActive) throw unauthorized("Account unavailable");
    return issueTokens(user);
  },

  async logout(rawToken: string): Promise<void> {
    await authRepository.revokeRefreshToken(hashToken(rawToken));
  },

  async me(userId: string): Promise<PublicUser> {
    const user = await authRepository.findById(userId);
    if (!user) throw unauthorized();
    return toPublicUser(user);
  },

  // --- OTP (phone verification) ---
  async requestOtp(phone: string): Promise<void> {
    const code = String(Math.floor(100_000 + Math.random() * 900_000));
    const codeHash = createHash("sha256").update(code).digest("hex");
    const expiresAt = new Date(Date.now() + 5 * 60_000); // 5 min
    await authRepository.storeOtp(phone, codeHash, expiresAt);
    await sms.send(phone, `Your Ridon verification code is ${code}. It expires in 5 minutes.`);
    if (env.NODE_ENV !== "production") {
      logger.info({ phone, code }, "🔐 OTP (dev only)");
    }
  },

  async verifyOtp(input: OtpVerifyInput): Promise<void> {
    const codeHash = createHash("sha256").update(input.code).digest("hex");
    const otp = await authRepository.findValidOtp(input.phone, codeHash);
    if (!otp) throw unauthorized("Invalid or expired code");
    await authRepository.consumeOtp(otp.id);
    await authRepository.setPhoneVerified(input.phone);
  },
};
