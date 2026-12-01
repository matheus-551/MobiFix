import { ApiError, apiRequest } from "@/shared/lib/api/http";
import { ensureApiUserFor } from "@/features/auth/services/apiAccountService";
import { splitFullName } from "@/features/auth/utils/apiUserSync";
import type { ProviderProfile } from "@/shared/types/domain";
import type { ApiUser } from "@/features/cliente/types";
import type { ApiProviderProfile, ApiProviderProfileInput, ApiSlot } from "../types";

export function ensureApiProviderUser(profile: ProviderProfile, email: string): Promise<ApiUser> {
  return ensureApiUserFor("PRESTADOR", {
    ...splitFullName(profile.responsibleName),
    email,
    telefone: profile.phone,
    uf: profile.state,
  });
}

export async function getMyApiProfile(): Promise<ApiProviderProfile | null> {
  try {
    return await apiRequest<ApiProviderProfile>("/prestadores/me/perfil");
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function saveMyApiProfile(
  input: ApiProviderProfileInput,
  exists: boolean,
): Promise<ApiProviderProfile> {
  return apiRequest<ApiProviderProfile>("/prestadores/me/perfil", {
    method: exists ? "PUT" : "POST",
    body: input,
  });
}

export function listMySlots(inicio: string, fim: string): Promise<ApiSlot[]> {
  return apiRequest<ApiSlot[]>("/prestadores/me/horarios", { query: { inicio, fim } });
}

export function createSlot(data: string, horaInicio: string, capacidadeTotal: number): Promise<ApiSlot> {
  return apiRequest<ApiSlot>("/prestadores/me/horarios", {
    method: "POST",
    body: { data, horaInicio, capacidadeTotal },
  });
}

export function updateSlot(
  id: string,
  capacidadeTotal: number,
  bloqueado: boolean,
  data?: string,
  horaInicio?: string,
): Promise<ApiSlot> {
  return apiRequest<ApiSlot>(`/prestadores/me/horarios/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: { capacidadeTotal, bloqueado, data, horaInicio },
  });
}
