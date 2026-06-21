import { z } from "zod";
import { phoneSchema } from "./common";

export const ORG_ROLES = ["owner", "admin", "member"] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

/** POST /organizations — the creator becomes the owner. */
export const createOrgSchema = z.object({
  name: z.string().trim().min(2).max(140),
  billingEmail: z.string().trim().toLowerCase().email().optional(),
  monthlyBudget: z.number().positive().max(10_000_000).optional(),
});
export type CreateOrgInput = z.infer<typeof createOrgSchema>;

/** POST /organizations/:id/members — add an existing user by phone. */
export const addMemberSchema = z.object({
  phone: phoneSchema,
  role: z.enum(["admin", "member"]).default("member"),
});
export type AddMemberInput = z.infer<typeof addMemberSchema>;

/** GET /organizations/:id/statement — billing window (defaults to this month). */
export const statementQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});
export type StatementQuery = z.infer<typeof statementQuerySchema>;
