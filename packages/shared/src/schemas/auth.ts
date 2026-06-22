import { z } from "zod";
import { USER_ROLES, GENDERS } from "../enums";
import { emailSchema, passwordSchema, phoneSchema } from "./common";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  email: emailSchema.optional(),
  password: passwordSchema,
  // Only passenger/driver may self-register; admins are provisioned internally.
  role: z.enum(["passenger", "driver"]).default("passenger"),
  gender: z.enum(GENDERS).default("unspecified"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  // Accept either phone or email as the identifier.
  identifier: z.string().trim().min(3),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});
export type RefreshInput = z.infer<typeof refreshSchema>;

export const otpRequestSchema = z.object({
  phone: phoneSchema,
});
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});
export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;

/** Public user shape returned by the API (never includes passwordHash). */
export const publicUserSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
  role: z.enum(USER_ROLES),
  gender: z.enum(GENDERS),
  profilePhotoUrl: z.string().nullable(),
  isPhoneVerified: z.boolean(),
  createdAt: z.string(),
});
export type PublicUser = z.infer<typeof publicUserSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthTokens = z.infer<typeof authTokensSchema>;

export type AuthResponse = { user: PublicUser } & AuthTokens;
