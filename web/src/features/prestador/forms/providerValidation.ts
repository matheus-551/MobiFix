import {
  compactErrors,
  required,
  validateAccepted,
  validateEmail,
  validateName,
  validatePasswordConfirmation,
  validateNewPassword,
  validatePhone,
  validateState,
} from "@/shared/validators/fields";
import type { ProviderFormValues, ProviderStep } from "../models/registration";

export type ProviderErrors = Partial<Record<keyof ProviderFormValues, string>>;

/** Valida somente os campos da etapa informada. Objeto vazio = etapa válida. */
export function validateProviderStep(step: ProviderStep["id"], values: ProviderFormValues): ProviderErrors {
  switch (step) {
    case "personal":
      return compactErrors({
        responsibleName: validateName(values.responsibleName, "o nome completo"),
        email: validateEmail(values.email),
        phone: validatePhone(values.phone),
        password: validateNewPassword(values.password),
        passwordConfirmation: validatePasswordConfirmation(values.password, values.passwordConfirmation),
      });
    case "company":
      return compactErrors({
        companyName: validateName(values.companyName, "o nome da empresa ou oficina"),
        address:
          values.address.trim() && values.address.trim().length <= 200
            ? null
            : "Informe um logradouro de até 200 caracteres.",
        number:
          values.number.trim() && values.number.length <= 20
            ? null
            : "Informe o número, com até 20 caracteres.",
        neighborhood:
          values.neighborhood.trim() && values.neighborhood.length <= 100
            ? null
            : "Informe o bairro, com até 100 caracteres.",
        complement: values.complement.length <= 100 ? null : "Use até 100 caracteres no complemento.",
        zipCode: values.zipCode.replace(/\D/g, "").length === 8 ? null : "Informe o CEP com oito dígitos.",
        city: required(values.city, "a cidade"),
        state: validateState(values.state),
      });
    case "specialties":
      return compactErrors({
        vehicleTypeIds: values.vehicleTypeIds.length ? null : "Selecione ao menos um tipo de veículo.",
        specialtyIds: values.specialtyIds.length ? null : "Selecione ao menos uma especialidade.",
      });
    case "confirmation":
      return compactErrors({ acceptedTerms: validateAccepted(values.acceptedTerms) });
    case "verification":
      // A verificação (quando ativa) é feita pelo link nativo do Firebase (VerifyEmailPanel); não há campo do formulário aqui.
      return {};
  }
}
