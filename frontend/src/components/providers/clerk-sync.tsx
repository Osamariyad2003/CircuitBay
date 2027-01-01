"use client";

import { useEffect } from "react";
import { useUser, useAuth } from "@clerk/nextjs";
import { useAuthStore } from "@/store/auth.store";
import { setClerkTokenGetter } from "@/lib/api/services";

export function ClerkSyncProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const setAuth = useAuthStore((s) => s.setAuth);

  useEffect(() => {
    setClerkTokenGetter(() => getToken());
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded) {
      setAuth(null, true);
      return;
    }

    if (user) {
      setAuth(
        {
          id: user.id,
          email: user.primaryEmailAddress?.emailAddress ?? "",
          fullName: user.fullName ?? user.firstName ?? "",
          role: (user.publicMetadata?.role as string) ?? "Customer",
        },
        false,
      );
    } else {
      setAuth(null, false);
    }
  }, [user, isLoaded, setAuth]);

  return <>{children}</>;
}
