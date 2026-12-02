"use client";

import { useState, type FormEvent } from "react";
import { Modal } from "@/features/cliente/components/Modal";
import { Button } from "@/shared/components/Button";
import { Alert } from "@/shared/components/Alert";
import { TextField } from "@/shared/components/FormControls";
import { getFriendlyError } from "@/shared/lib/api/http";
import { todayIso, formatTime } from "@/features/cliente/utils/dates";
import { updateSlot } from "../services/providerApiService";
import type { ApiSlot } from "../types";

export function SlotEditor({
  slot,
  onClose,
  onSaved,
}: {
  slot: ApiSlot;
  onClose: () => void;
  onSaved: (date: string) => void;
}) {
  const [date, setDate] = useState(slot.data);
  const [time, setTime] = useState(formatTime(slot.horaInicio));
  const [capacity, setCapacity] = useState(String(slot.capacidadeTotal));
  const [blocked, setBlocked] = useState(slot.bloqueado);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const total = Number(capacity);
    if (!capacity.trim() || !Number.isSafeInteger(total) || total < 0) {
      setError("Informe uma capacidade inteira, igual ou maior que zero.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateSlot(slot.id, total, blocked, date, time);
      onSaved(date);
    } catch (error) {
      setError(getFriendlyError(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Editar horário"
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <form onSubmit={save} className="space-y-5">
        <p className="text-sm text-gray-600">
          Data e hora só podem ser alteradas se não houver agendamentos vinculados. A capacidade deve
          respeitar as vagas já reservadas.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Data"
            type="date"
            value={date}
            min={todayIso()}
            required
            onChange={(event) => setDate(event.target.value)}
          />
          <TextField
            label="Hora"
            type="time"
            value={time}
            required
            onChange={(event) => setTime(event.target.value)}
          />
        </div>
        <TextField
          label="Capacidade total"
          type="number"
          min={0}
          step={1}
          value={capacity}
          required
          onChange={(event) => setCapacity(event.target.value)}
        />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={blocked} onChange={(event) => setBlocked(event.target.checked)} />
          Horário bloqueado
        </label>
        {error && <Alert tone="error">{error}</Alert>}
        <div className="flex gap-3">
          <Button variant="secondary" disabled={saving} onClick={onClose}>
            Voltar
          </Button>
          <Button type="submit" loading={saving}>
            Salvar alterações
          </Button>
        </div>
      </form>
    </Modal>
  );
}
