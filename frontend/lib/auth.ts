"use client";

import { apiFetch } from "./api";
import type { AuthResponse, LoginInput, RegisterInput, PublicUser } from "@ridon/shared";

const ACCESS_KEY = "ridon.access";
const REFRESH_KEY = "ridon.refresh";
const USER_KEY = "ridon.user";

export function storeSession(res: AuthResponse) {
  localStorage.setItem(ACCESS_KEY, res.accessToken);
  localStorage.setItem(REFRESH_KEY, res.refreshToken);
  localStorage.setItem(USER_KEY, JSON.stringify(res.user));
}

export function clearSession() {
  [ACCESS_KEY, REFRESH_KEY, USER_KEY].forEach((k) => localStorage.removeItem(k));
}

export function getAccessToken() {
  return typeof window === "undefined" ? null : localStorage.getItem(ACCESS_KEY);
}

export function getStoredUser(): PublicUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as PublicUser) : null;
}

export async function register(input: RegisterInput): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
  storeSession(res);
  return res;
}

export async function login(input: LoginInput): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  storeSession(res);
  return res;
}

/** Where to send a user after auth, based on role. */
export function landingPathFor(user: PublicUser): string {
  switch (user.role) {
    case "driver":
      return "/dashboard";
    case "admin":
      return "/admin/dashboard";
    default:
      return "/home";
  }
}
