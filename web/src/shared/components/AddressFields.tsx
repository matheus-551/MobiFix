"use client";

import { useId } from "react";
import { TextField, SelectField } from "./FormControls";
import { useCepLookup } from "@/shared/hooks/useCepLookup";
import { BRAZILIAN_STATES } from "@/shared/constants/catalog";
import type { AddressValues } from "@/shared/services/addressService";

export function AddressFields({
  value,
  onChange,
  required = true,
  errors = {},
  showState = true,
}: {
  value: AddressValues;
  onChange: (value: AddressValues) => void;
  required?: boolean;
  showState?: boolean;
  errors?: Partial<Record<keyof AddressValues, string>>;
}) {
  const id = useId();
  const status = useCepLookup(value.cep, (found) => onChange({ ...value, ...found }));
  const update = (field: keyof AddressValues, text: string) => onChange({ ...value, [field]: text });

  return (
    <fieldset className="space-y-4">
      <legend className="mb-3 text-sm font-semibold text-gray-800">
        Endereço{!required && " (opcional)"}
      </legend>
      {!required && (
        <p className="text-xs text-gray-500">
          Se informar um endereço, preencha todos os campos, exceto complemento.
        </p>
      )}
      <TextField
        label="CEP"
        name={`${id}-cep`}
        value={value.cep}
        error={errors.cep}
        maxLength={9}
        inputMode="numeric"
        autoComplete="postal-code"
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 8);
          update("cep", digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits);
        }}
        required={required}
      />
      {status && (
        <p role="status" className={`text-xs ${status.error ? "text-red-600" : "text-gray-600"}`}>
          {status.message}
        </p>
      )}
      <TextField
        label="Logradouro"
        name={`${id}-logradouro`}
        value={value.logradouro}
        error={errors.logradouro}
        maxLength={200}
        onChange={(event) => update("logradouro", event.target.value)}
        required={required}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Número"
          name={`${id}-numero`}
          value={value.numero}
          error={errors.numero}
          maxLength={20}
          onChange={(event) => update("numero", event.target.value)}
          required={required}
        />
        <TextField
          label="Complemento"
          name={`${id}-complemento`}
          value={value.complemento}
          error={errors.complemento}
          maxLength={100}
          onChange={(event) => update("complemento", event.target.value)}
        />
        <TextField
          label="Bairro"
          name={`${id}-bairro`}
          value={value.bairro}
          error={errors.bairro}
          maxLength={100}
          onChange={(event) => update("bairro", event.target.value)}
          required={required}
        />
        <TextField
          label="Cidade"
          name={`${id}-cidade`}
          value={value.cidade}
          error={errors.cidade}
          maxLength={100}
          onChange={(event) => update("cidade", event.target.value)}
          required={required}
        />
        {showState && (
          <SelectField
            label="UF"
            name={`${id}-uf`}
            value={value.uf}
            error={errors.uf}
            options={BRAZILIAN_STATES.map((uf) => ({ value: uf, label: uf }))}
            placeholder="Selecione"
            onChange={(event) => update("uf", event.target.value)}
            required={required}
          />
        )}
      </div>
    </fieldset>
  );
}
