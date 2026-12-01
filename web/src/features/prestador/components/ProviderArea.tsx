"use client";

import { useMemo, type ReactNode } from "react";
import { RequireAuth } from "@/features/auth/components/RouteGuards";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProviderProfile } from "@/features/auth/services/accountService";
import { getFriendlyError } from "@/shared/lib/api/http";
import { useAsync } from "@/shared/hooks/useAsync";
import { ProviderContext, type ProviderContextValue } from "../context/ProviderContext";
import { ProviderShell } from "./ProviderShell";

function ProviderProviders({ children }: { children: ReactNode }) {
  const { user, account } = useAuth();
  const uid = user?.uid ?? "";
  const { data: profile, error, loading, reload: reloadProfile } = useAsync(() => getProviderProfile(), uid, uid !== "");

  const value = useMemo<ProviderContextValue>(
    () => ({
      uid,
      email: account?.email ?? user?.email ?? null,
      profile,
      loaded: !loading,
      error: error ? getFriendlyError(error) : null,
      reloadProfile,
      displayName: profile?.displayName ?? user?.displayName ?? "",
    }),
    [uid, account?.email, user?.email, user?.displayName, profile, error, loading, reloadProfile],
  );

  return (
    <ProviderContext.Provider value={value}>
      <ProviderShell>{children}</ProviderShell>
    </ProviderContext.Provider>
  );
}

export function ProviderArea({ children }: { children: ReactNode }) {
  return (

    <RequireAuth role="provider">
      <ProviderProviders>{children}</ProviderProviders>
    </RequireAuth>
  );
}
