"use client";

import { useMemo, type ReactNode } from "react";
import { RequireAuth } from "@/features/auth/components/RouteGuards";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getClientProfile } from "@/features/auth/services/accountService";
import { useAsync } from "@/shared/hooks/useAsync";
import { ClientContext, type ClientContextValue } from "../context/ClientContext";
import { NotificationsProvider } from "../context/NotificationsContext";
import { ToastProvider } from "./feedback/ToastContext";
import { ClientShell } from "./ClientShell";

function ClientProviders({ children }: { children: ReactNode }) {
  const { user, account } = useAuth();
  const uid = user?.uid ?? "";
  const { data: profile, reload: reloadProfile } = useAsync(() => getClientProfile(), uid, uid !== "");

  const value = useMemo<ClientContextValue>(
    () => ({
      uid,
      email: account?.email ?? user?.email ?? null,
      profile,
      firstName: profile?.firstName ?? user?.displayName?.split(" ")[0] ?? "",
      fullName: profile ? `${profile.firstName} ${profile.lastName}` : (user?.displayName ?? ""),
      reloadProfile,
    }),
    [uid, account?.email, user?.email, user?.displayName, profile, reloadProfile],
  );

  return (
    <ClientContext.Provider value={value}>
      <ToastProvider>
        <NotificationsProvider>
          <ClientShell>{children}</ClientShell>
        </NotificationsProvider>
      </ToastProvider>
    </ClientContext.Provider>
  );
}

export function ClientArea({ children }: { children: ReactNode }) {
  return (

    <RequireAuth role="client">
      <ClientProviders>{children}</ClientProviders>
    </RequireAuth>
  );
}
