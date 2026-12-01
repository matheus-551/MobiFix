"use client";

import { BRAZILIAN_STATES } from "@/shared/constants/catalog";
import { EMAIL_VERIFICATION_ENABLED } from "@/shared/config/features";
import { PasswordField, SelectField, TextField } from "@/shared/components/FormControls";
import { formatPhone } from "@/shared/utils/format";
import { TermsCheckbox } from "@/features/auth/components/TermsCheckbox";
import type { ProviderFormValues } from "../models/registration";
import type { ProviderErrors } from "./providerValidation";
import { ErrorState, LoadingBlock } from "@/features/cliente/components/StateViews";
import type { CatalogItem } from "@/features/cliente/types";
import { CheckboxGroup } from "./ProviderFormFields";

export interface StepProps {
  values: ProviderFormValues;
  catalog: { vehicleTypes: CatalogItem[]; specialties: CatalogItem[] } | null;
  catalogError: string | null;
  reloadCatalogs: () => void;
  errors: ProviderErrors;
  update: <K extends keyof ProviderFormValues>(key: K, value: ProviderFormValues[K]) => void;
}

const STATE_OPTIONS = BRAZILIAN_STATES.map((uf) => ({ value: uf, label: uf }));

export function PersonalStep({ values, errors, update }: StepProps) {
  return (
    <div className="space-y-4">
      <TextField
        label="Nome Completo"
        name="responsibleName"
        autoComplete="name"
        placeholder="Ex: Roberto Carlos da Silva"
        value={values.responsibleName}
        onChange={(e) => update("responsibleName", e.target.value)}
        error={errors.responsibleName}
        required
      />
      <TextField
        label="E-mail de Trabalho"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="roberto@autotech.com"
        value={values.email}
        onChange={(e) => update("email", e.target.value)}
        error={errors.email}
        required
      />
      <TextField
        label="Telefone"
        type="tel"
        name="phone"
        autoComplete="tel-national"
        inputMode="tel"
        placeholder="(51) 99999-9999"
        value={values.phone}
        onChange={(e) => update("phone", formatPhone(e.target.value))}
        error={errors.phone}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <PasswordField
          label="Senha"
          name="password"
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          hint="Use letras e números."
          value={values.password}
          onChange={(e) => update("password", e.target.value)}
          error={errors.password}
          required
        />
        <PasswordField
          label="Confirmar Senha"
          name="passwordConfirmation"
          autoComplete="new-password"
          placeholder="Repita a senha"
          value={values.passwordConfirmation}
          onChange={(e) => update("passwordConfirmation", e.target.value)}
          error={errors.passwordConfirmation}
          required
        />
      </div>
    </div>
  );
}

export function CompanyStep({ values, errors, update }: StepProps) {
  return (
    <div className="space-y-4">
      <TextField
        label="Nome da Empresa / Oficina"
        name="companyName"
        autoComplete="organization"
        placeholder="Ex: AutoTech Solutions"
        value={values.companyName}
        onChange={(e) => update("companyName", e.target.value)}
        error={errors.companyName}
        required
      />

      <TextField
        label="Logradouro"
        name="address"
        autoComplete="street-address"
        placeholder="Rua Júlio de Castilhos"
        value={values.address}
        onChange={(e) => update("address", e.target.value)}
        error={errors.address}
        required
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Número"
          name="number"
          value={values.number}
          onChange={(event) => update("number", event.target.value)}
          error={errors.number}
          required
        />
        <TextField
          label="Bairro"
          name="neighborhood"
          value={values.neighborhood}
          onChange={(event) => update("neighborhood", event.target.value)}
          error={errors.neighborhood}
          required
        />
        <TextField
          label="Complemento"
          name="complement"
          value={values.complement}
          onChange={(event) => update("complement", event.target.value)}
          error={errors.complement}
        />
        <TextField
          label="CEP"
          name="zipCode"
          inputMode="numeric"
          autoComplete="postal-code"
          value={values.zipCode}
          onChange={(event) => update("zipCode", event.target.value)}
          error={errors.zipCode}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <TextField
          label="Cidade"
          name="city"
          autoComplete="address-level2"
          placeholder="Ex: Porto Alegre"
          value={values.city}
          onChange={(e) => update("city", e.target.value)}
          error={errors.city}
          required
        />
        <SelectField
          label="Estado"
          name="state"
          autoComplete="address-level1"
          placeholder="UF"
          options={STATE_OPTIONS}
          value={values.state}
          onChange={(e) => update("state", e.target.value)}
          error={errors.state}
          required
        />
      </div>
    </div>
  );
}

export function SpecialtiesStep({
  values,
  errors,
  update,
  catalog,
  catalogError,
  reloadCatalogs,
}: StepProps) {
  if (catalogError) return <ErrorState message={catalogError} onRetry={reloadCatalogs} />;
  if (!catalog) return <LoadingBlock label="Carregando tipos de veículo e especialidades..." />;
  return (
    <div className="space-y-6">
      <CheckboxGroup
        legend="Tipos de veículo atendidos"
        options={catalog.vehicleTypes.map((item) => ({ id: String(item.id), name: item.nome }))}
        selected={values.vehicleTypeIds}
        onChange={(ids) => update("vehicleTypeIds", ids)}
        error={errors.vehicleTypeIds}
      />
      <CheckboxGroup
        legend="Especialidades e tipos de serviço"
        options={catalog.specialties.map((item) => ({ id: String(item.id), name: item.nome }))}
        selected={values.specialtyIds}
        onChange={(ids) => update("specialtyIds", ids)}
        error={errors.specialtyIds}
      />
    </div>
  );
}

export function ConfirmationStep({ values, errors, update, catalog }: StepProps) {
  const vehicleNames = (catalog?.vehicleTypes ?? [])
    .filter((item) => values.vehicleTypeIds.includes(String(item.id)))
    .map((item) => item.nome)
    .join(", ");
  const specialtyNames = (catalog?.specialties ?? [])
    .filter((item) => values.specialtyIds.includes(String(item.id)))
    .map((item) => item.nome)
    .join(", ");
  const rows: [string, string][] = [
    ["Responsável", values.responsibleName],
    ["E-mail", values.email],
    ["Telefone", values.phone],
    ["Empresa / Oficina", values.companyName],
    [
      "Endereço",
      `${values.address}, ${values.number}, ${values.neighborhood}, ${values.city} - ${values.state}, CEP ${values.zipCode}`,
    ],
    ["Veículos", vehicleNames],
    ["Especialidades", specialtyNames],
  ];

  return (
    <div className="space-y-5">
      <dl className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-gray-50 text-sm">
        {rows.map(([term, description]) => (
          <div key={term} className="grid gap-0.5 px-4 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-3">
            <dt className="text-xs font-semibold text-gray-500">{term}</dt>
            <dd className="break-words text-gray-800">{description}</dd>
          </div>
        ))}
      </dl>
      <p className="rounded-lg bg-orange-50 px-4 py-3 text-xs text-orange-900">
        {EMAIL_VERIFICATION_ENABLED
          ? "Ao continuar, criaremos sua conta e enviaremos um link de verificação para o e-mail informado; o acesso só é liberado depois que você clicar nesse link. "
          : "Ao continuar, criaremos sua conta e você já poderá acessá-la. "}
        Seu perfil profissional ficará disponível na busca após a conclusão do cadastro.
      </p>
      <TermsCheckbox
        checked={values.acceptedTerms}
        onChange={(checked) => update("acceptedTerms", checked)}
        error={errors.acceptedTerms}
      />
    </div>
  );
}
