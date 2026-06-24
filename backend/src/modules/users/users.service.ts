import type { TrustedContactInput, UpdateProfileInput } from "@ridon/shared";
import { conflict, notFound } from "../../lib/errors.js";
import { authRepository } from "../auth/auth.repository.js";
import { usersRepository } from "./users.repository.js";

export const usersService = {
  async updateProfile(userId: string, input: UpdateProfileInput) {
    if (input.email) {
      const existing = await authRepository.findByEmail(input.email);
      if (existing && existing.id !== userId) {
        throw conflict("An account with this email already exists");
      }
    }
    const row = await usersRepository.updateProfile(userId, input);
    if (!row) throw notFound("User not found");
    return row;
  },

  listTrustedContacts(userId: string) {
    return usersRepository.listTrustedContacts(userId);
  },

  addTrustedContact(userId: string, input: TrustedContactInput) {
    return usersRepository.addTrustedContact(userId, input);
  },

  async deleteTrustedContact(userId: string, id: string) {
    const ok = await usersRepository.deleteTrustedContact(userId, id);
    if (!ok) throw notFound("Trusted contact not found");
  },
};
