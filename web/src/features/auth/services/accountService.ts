import { ApiError, apiRequest } from "@/shared/lib/api/http";
import type { ApiUser } from "@/features/cliente/types";
import type { ApiProviderProfile } from "@/features/prestador/types";
import type { ClientProfile, ProviderProfile, UserAccount } from "@/shared/types/domain";

export const ACCOUNT_CHANGED_EVENT = "mobifix:account-changed";

export function notifyAccountChanged(): void {
  window.dispatchEvent(new Event(ACCOUNT_CHANGED_EVENT));
}

export async function getAccount(): Promise<UserAccount | null> {
  try {
    const user = await apiRequest<ApiUser>("/usuarios/me");
    return {
      email: user.email,
      role: user.tipo === "PRESTADOR" ? "provider" : "client",
      status: user.ativo ? "active" : "suspended",
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getClientProfile(): Promise<ClientProfile> {
  const user = await apiRequest<ApiUser>("/usuarios/me");
  if (user.tipo !== "CLIENTE" || !user.ativo) throw new ApiError(403, "Conta de cliente indisponível.");
  return {
    firstName: user.nome,
    lastName: user.sobrenome,
    phone: user.telefone,
    state: user.uf,
    createdAt: null,
    updatedAt: null,
  };
}

export async function getProviderProfile(): Promise<ProviderProfile> {
  const user = await apiRequest<ApiUser>("/usuarios/me");
  if (user.tipo !== "PRESTADOR" || !user.ativo) throw new ApiError(403, "Conta de prestador indisponível.");
  let profile: ApiProviderProfile | null = null;
  try {
    profile = await apiRequest<ApiProviderProfile>("/prestadores/me/perfil");
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
  }
  return {
    professionalProfileId: profile?.id ?? null,
    responsibleName: `${user.nome} ${user.sobrenome}`,
    displayName: profile?.nomeFantasia || `${user.nome} ${user.sobrenome}`,
    phone: user.telefone,
    address: profile?.endereco.logradouro ?? "",
    city: profile?.endereco.cidade ?? "",
    state: profile?.endereco.uf ?? user.uf,
    vehicleTypeIds: profile?.tiposVeiculoIds.map(String) ?? [],
    specialtyIds: profile?.especialidadeIds.map(String) ?? [],
    createdAt: null,
    updatedAt: null,
  };
}
