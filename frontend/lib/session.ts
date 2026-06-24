"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicUser, UserRole } from "@ridon/shared";
import { getAccessToken, getStoredUser } from "./auth";

/** Client-side route guard: redirects unauthenticated/role-mismatched users. */
export function useSession(requiredRole?: UserRole) {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    if (!u || !getAccessToken()) {
      router.replace("/login");
      return;
    }
    if (requiredRole && u.role !== requiredRole) {
      router.replace("/");
      return;
    }
    setUser(u);
    setReady(true);
  }, [router, requiredRole]);

  return { user, ready };
}
