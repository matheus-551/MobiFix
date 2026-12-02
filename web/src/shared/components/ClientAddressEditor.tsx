"use client";

import { useState, type FormEvent } from "react";
import { useAsync } from "@/shared/hooks/useAsync";
import { getFriendlyError } from "@/shared/lib/api/http";
import {
  EMPTY_ADDRESS,
  getMyAddress,
  saveMyAddress,
  type AddressValues,
} from "@/shared/services/addressService";
import { AddressFields } from "./AddressFields";
import { Button } from "./Button";
import { Alert } from "./Alert";

export function ClientAddressEditor() {
  const { data, error, loading, reload } = useAsync(getMyAddress, "my-address");
  const [draft, setDraft] = useState<AddressValues | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveMyAddress(draft ?? data ?? EMPTY_ADDRESS);
      setFeedback({ error: false, message: "Endereço atualizado." });
    } catch (error) {
      setFeedback({ error: true, message: getFriendlyError(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
      {loading ? (
        <p>Carregando endereço...</p>
      ) : error ? (
        <>
          <Alert tone="error">{getFriendlyError(error)}</Alert>
          <Button onClick={reload}>Tentar novamente</Button>
        </>
      ) : (
        <form onSubmit={save} className="space-y-5">
          <AddressFields value={draft ?? data ?? EMPTY_ADDRESS} onChange={setDraft} required={false} />
          {feedback && <Alert tone={feedback.error ? "error" : "success"}>{feedback.message}</Alert>}
          <Button type="submit" loading={saving}>
            Salvar endereço
          </Button>
        </form>
      )}
    </section>
  );
}
