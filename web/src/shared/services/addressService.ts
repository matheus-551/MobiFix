import { ApiError, apiRequest } from "@/shared/lib/api/http";

export interface AddressValues {
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
}

export const EMPTY_ADDRESS: AddressValues = {
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
  cep: "",
};

export function hasAddress(address: AddressValues): boolean {
  return [address.cep, address.logradouro, address.numero, address.bairro, address.cidade].some((value) =>
    value.trim(),
  );
}

export function validateOptionalAddress(address: AddressValues): string | null {
  if (!hasAddress(address)) return null;
  if (
    !address.logradouro.trim() ||
    !address.numero.trim() ||
    !address.bairro.trim() ||
    !address.cidade.trim() ||
    !address.uf ||
    address.cep.replace(/\D/g, "").length !== 8
  ) {
    return "Ao informar um endereço, preencha CEP, logradouro, número, bairro, cidade e UF.";
  }
  return null;
}

export async function getMyAddress(): Promise<AddressValues> {
  try {
    const address = await apiRequest<AddressValues>("/usuarios/me/endereco");
    return { ...address, complemento: address.complemento ?? "" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { ...EMPTY_ADDRESS };
    throw error;
  }
}

export function saveMyAddress(address: AddressValues): Promise<void> {
  const error = validateOptionalAddress(address);
  if (error) return Promise.reject(new ApiError(400, error));
  return apiRequest<void>(
    "/usuarios/me/endereco",
    hasAddress(address)
      ? {
          method: "PUT",
          body: { ...address, cep: address.cep.replace(/\D/g, "") },
        }
      : { method: "DELETE" },
  );
}

export async function lookupCep(cep: string, signal: AbortSignal): Promise<Partial<AddressValues>> {
  const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal });
  if (!response.ok)
    throw new Error("Não foi possível consultar o CEP. Você pode preencher o endereço manualmente.");
  const result = await response.json();
  if (result.erro)
    throw new Error("CEP não encontrado. Confira o número ou preencha o endereço manualmente.");
  return {
    logradouro: result.logradouro ?? "",
    bairro: result.bairro ?? "",
    cidade: result.localidade ?? "",
    uf: result.uf ?? "",
  };
}
