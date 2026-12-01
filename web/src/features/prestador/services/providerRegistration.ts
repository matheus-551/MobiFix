import { onlyDigits } from "@/shared/utils/format";
import {
  createAccount,
  startVerification,
  type RegistrationResult,
} from "@/features/auth/services/authService";
import { syncApiUserAfterSignup } from "@/features/auth/services/apiAccountService";
import { splitFullName } from "@/features/auth/utils/apiUserSync";
import type { ProviderFormValues } from "../models/registration";
import { getMyApiProfile, saveMyApiProfile } from "./providerApiService";

export async function registerProvider(values: ProviderFormValues): Promise<RegistrationResult> {
  const email = values.email.trim().toLowerCase();
  const responsibleName = values.responsibleName.trim();
  const user = await createAccount(email, values.password, responsibleName);

  await syncApiUserAfterSignup("PRESTADOR", {
    ...splitFullName(responsibleName),
    email,
    telefone: values.phone,
    uf: values.state,
  });
  const profile = await getMyApiProfile();
  await saveMyApiProfile(
    {
      nomeFantasia: values.companyName.trim(),
      descricao: "",
      endereco: {
        logradouro: values.address.trim(),
        numero: values.number.trim(),
        complemento: values.complement.trim() || null,
        bairro: values.neighborhood.trim(),
        cidade: values.city.trim(),
        uf: values.state,
        cep: onlyDigits(values.zipCode),
      },
      tiposVeiculoIds: values.vehicleTypeIds.map(Number),
      especialidadeIds: values.specialtyIds.map(Number),
    },
    profile !== null,
  );
  return startVerification(user);
}
