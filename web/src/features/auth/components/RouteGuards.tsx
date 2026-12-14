"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { routes } from "@/routes";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { isEmailAccessGranted } from "@/shared/config/features";
import { LoadingScreen } from "@/shared/components/LoadingScreen";
import type { UserRole } from "@/shared/types/domain";
import { ROUTE_PROTECTION_ENABLED } from "../config/routeProtection";
import { useAuth } from "../hooks/useAuth";
import { signOutUser } from "../services/authService";
import { homeForRole } from "../utils/homeFor";

export function RequireAuth({ role, children }: { role: UserRole; children: ReactNode }) {
  if (!ROUTE_PROTECTION_ENABLED) return <>{children}</>;
  return <ProtectedRoute role={role}>{children}</ProtectedRoute>;
}

function ProtectedRoute({ role, children }: { role: UserRole; children: ReactNode }) {
  const router = useRouter();
  const { status, user, emailVerified, account, error } = useAuth();

  let redirectTo: string | null = null;
  if (status === "ready" && !error) {
    if (!user) redirectTo = routes.login;
    else if (!isEmailAccessGranted(emailVerified)) redirectTo = routes.verifyEmail;
    else if (account && account.role !== role && account.role !== "admin")
      redirectTo = homeForRole(account.role);
    // Autenticado, mas sem perfil no MobiFix: retoma o cadastro em vez de mostrar um erro.
    else if (!account)
      redirectTo = `${role === "provider" ? routes.providerSignup : routes.signup}?retomar=1&email=${encodeURIComponent(user.email ?? "")}`;
  }

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (status === "loading" || redirectTo) return <LoadingScreen />;

  if (error || !account) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f6f8] px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-sm">
          <Alert tone="error">
            {error ?? "Não encontramos o perfil desta conta. Entre em contato com o suporte."}
          </Alert>
          <Button variant="secondary" onClick={() => void signOutUser()}>
            Sair
          </Button>
        </div>
      </main>
    );
  }

  if (account.role === "admin") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f6f8] px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-sm">
          <Alert tone="info">
            Contas administrativas não possuem painel na versão web. Use uma conta de cliente ou de prestador.
          </Alert>
          <Button variant="secondary" onClick={() => void signOutUser()}>
            Sair
          </Button>
        </div>
      </main>
    );
  }

  if (account.status === "suspended") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f6f8] px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-sm">
          <Alert tone="error">Esta conta está suspensa. Entre em contato com o suporte.</Alert>
          <Button variant="secondary" onClick={() => void signOutUser()}>
            Sair
          </Button>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}

export function GuestOnly({ children, hold = false }: { children: ReactNode; hold?: boolean }) {
  const router = useRouter();
  const { status, user, emailVerified, account } = useAuth();

  let redirectTo: string | null = null;
  if (user && !hold) {
    if (!isEmailAccessGranted(emailVerified)) redirectTo = routes.verifyEmail;
    else if (status === "ready" && account) redirectTo = homeForRole(account.role);
  }

  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (status === "loading" && user === null) return <LoadingScreen />;
  if (redirectTo) return <LoadingScreen />;
  return <>{children}</>;
}
