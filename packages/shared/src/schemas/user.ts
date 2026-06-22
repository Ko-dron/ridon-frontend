import { z } from "zod";
import { emailSchema, phoneSchema } from "./common";

/** PATCH /users/me — editable profile fields. */
export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    email: emailSchema.optional(),
    profilePhotoUrl: z.string().trim().url().max(2000).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: "No fields to update" });
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

/** POST /users/me/trusted-contacts. */
export const trustedContactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: phoneSchema,
  relationship: z.string().trim().max(40).optional(),
});
export type TrustedContactInput = z.infer<typeof trustedContactSchema>;
