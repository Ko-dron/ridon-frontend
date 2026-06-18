import type { AddMemberInput, CreateOrgInput, OrgRole } from "@ridon/shared";
import { apiFetch } from "./api";
import { getAccessToken } from "./auth";

export interface OrgListItem {
  id: string;
  name: string;
  role: OrgRole;
  monthlyBudget: string | null;
}

export interface OrgMember {
  id: string;
  role: OrgRole;
  user: { id: string; fullName: string; phone: string };
}

export interface OrgDetail {
  id: string;
  name: string;
  ownerId: string;
  billingEmail: string | null;
  monthlyBudget: string | null;
  createdAt: string;
  members: OrgMember[];
}

export interface Statement {
  from: string;
  to: string;
  currency: string;
  trips: number;
  amount: number;
  byMember: { userId: string; name: string; trips: number; amount: number }[];
}

function authed<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiFetch<T>(path, { ...options, token: getAccessToken() ?? undefined });
}

const body = (v: unknown) => JSON.stringify(v);

export const orgsApi = {
  list: () => authed<{ organizations: OrgListItem[] }>("/organizations"),

  create: (input: CreateOrgInput) =>
    authed<{ organization: OrgDetail }>("/organizations", { method: "POST", body: body(input) }),

  get: (id: string) => authed<{ organization: OrgDetail }>(`/organizations/${id}`),

  addMember: (id: string, input: AddMemberInput) =>
    authed<{ member: OrgMember }>(`/organizations/${id}/members`, { method: "POST", body: body(input) }),

  removeMember: (id: string, userId: string) =>
    authed<{ ok: boolean }>(`/organizations/${id}/members/${userId}`, { method: "DELETE" }),

  statement: (id: string) => authed<{ statement: Statement }>(`/organizations/${id}/statement`),
};
