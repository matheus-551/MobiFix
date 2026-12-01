import { notifyAccountChanged } from "./accountService";
import { apiRequest } from "@/shared/lib/api/http";
import type { ApiUser } from "@/features/cliente/types";
import { syncApiUser, type ApiUserCreateData, type ApiUserType } from "../utils/apiUserSync";

export function ensureApiUserFor(tipo: ApiUserType, create: ApiUserCreateData | null): Promise<ApiUser> {
  return syncApiUser(apiRequest, tipo, create);
}

export async function syncApiUserAfterSignup(tipo: ApiUserType, create: ApiUserCreateData): Promise<void> {
  await ensureApiUserFor(tipo, create);
  notifyAccountChanged();
}

export function deactivateApiAccount(): Promise<void> {
  return apiRequest<void>("/usuarios/me", { method: "DELETE" });
}
