"use client";

import { useEffect } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import { useAuthStore } from "@/store/auth.store";
import { setClerkTokenGetter } from "@/lib/api/services";

export function ClerkSyncProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const setUser = useAuthStore((s) => s.setUser);

  useEffect(() => {
    setClerkTokenGetter(() => getToken());
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded) return;

    if (user) {
      setUser({
        id: user.id,
        email: user.primaryEmailAddress?.emailAddress ?? "",
        fullName: user.fullName ?? user.firstName ?? "",
        role: (user.publicMetadata?.role as string) ?? "Customer",
      });
    } else {
      setUser(null);
    }
  }, [user, isLoaded, setUser]);

  return <>{children}</>;
}
