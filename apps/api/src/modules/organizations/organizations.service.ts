import type { AddMemberInput, CreateOrgInput, StatementQuery } from "@ridon/shared";
import { badRequest, conflict, forbidden, notFound } from "../../lib/errors.js";
import { authRepository } from "../auth/auth.repository.js";
import { organizationsRepository } from "./organizations.repository.js";

const MANAGERS = new Set(["owner", "admin"]);

export const organizationsService = {
  create(userId: string, input: CreateOrgInput) {
    return organizationsRepository.create({ ownerId: userId, ...input });
  },

  list(userId: string) {
    return organizationsRepository.listForUser(userId);
  },

  /** Membership row or a 403 — the gate every org operation passes through. */
  async requireMember(orgId: string, userId: string) {
    const member = await organizationsRepository.membership(orgId, userId);
    if (!member) throw forbidden("You are not a member of this organization");
    return member;
  },

  async get(orgId: string, userId: string) {
    await this.requireMember(orgId, userId);
    const org = await organizationsRepository.findById(orgId);
    if (!org) throw notFound("Organization not found");
    return org;
  },

  async addMember(orgId: string, actorId: string, input: AddMemberInput) {
    const actor = await this.requireMember(orgId, actorId);
    if (!MANAGERS.has(actor.role)) throw forbidden("Only owners or admins can add members");

    const user = await authRepository.findByPhone(input.phone);
    if (!user) throw notFound("No user found with that phone number");

    const added = await organizationsRepository.addMember(orgId, user.id, input.role);
    if (!added) throw conflict("That user is already a member");
    return added;
  },

  async removeMember(orgId: string, actorId: string, targetUserId: string) {
    const actor = await this.requireMember(orgId, actorId);
    if (!MANAGERS.has(actor.role)) throw forbidden("Only owners or admins can remove members");

    const target = await organizationsRepository.membership(orgId, targetUserId);
    if (!target) throw notFound("That user is not a member");
    if (target.role === "owner") throw badRequest("The owner cannot be removed");

    await organizationsRepository.removeMember(orgId, targetUserId);
  },

  /** A member bills one of their own completed rides to the organization. */
  async chargeRide(orgId: string, userId: string, rideId: string) {
    await this.requireMember(orgId, userId);
    const ride = await organizationsRepository.chargeRide(orgId, rideId, userId);
    if (!ride) {
      throw badRequest("Ride must be a completed ride of yours that isn't already billed");
    }
    return ride;
  },

  async statement(orgId: string, actorId: string, q: StatementQuery) {
    const actor = await this.requireMember(orgId, actorId);
    if (!MANAGERS.has(actor.role)) throw forbidden("Only owners or admins can view statements");

    const now = new Date();
    const from = q.from ?? new Date(now.getFullYear(), now.getMonth(), 1);
    const to = q.to ?? now;
    const data = await organizationsRepository.statement(orgId, from, to);
    return { from, to, currency: "GHS", ...data };
  },
};
