"use client";

import { useState, type FormEvent } from "react";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { TextField } from "@/shared/components/FormControls";
import { Modal } from "@/features/cliente/components/Modal";
import { isFuture, todayIso } from "@/features/cliente/utils/dates";
import { getFriendlyError } from "@/shared/lib/api/http";
import { createSlot } from "../services/providerApiService";

export function CreateSlotForm({
    date: initial,
    onClose,
    onSaved,
}: {
    date: string;
    onClose: () => void;
    onSaved: (date: string) => void;
}) {
    const [date, setDate] = useState(initial);

    const [time, setTime] = useState("08:00");

    const [capacity, setCapacity] = useState("3");

    const [saving, setSaving] = useState(false);

    const [error, setError] = useState<string | null>(null);

    async function save(event: FormEvent) {
        event.preventDefault();

        if (saving) return;

        const total = Number(capacity);

        if (
            !capacity.trim() ||
            !Number.isSafeInteger(total) ||
            total < 1 ||
            !isFuture(date, time)
        ) {
            setError(
                "Informe um horário futuro e uma capacidade inteira maior que zero.",
            );
            return;
        }

        setSaving(true);
        setError(null);

        try {
            await createSlot(date, time, total);
            onSaved(date);
        } catch (failure) {
            setError(getFriendlyError(failure));
        } finally {
            setSaving(false);
        }
    }

    return (
        <Modal
            title="Criar horário"
            onClose={() => {
                if (!saving) onClose();
            }}
        >
            <form onSubmit={save} className="space-y-5">
                {error && <Alert tone="error">{error}</Alert>}

                <TextField
                    label="Data"
                    type="date"
                    min={todayIso()}
                    value={date}
                    onChange={(event) => setDate(event.target.value)}
                    required
                />

                <TextField
                    label="Horário"
                    type="time"
                    value={time}
                    onChange={(event) => setTime(event.target.value)}
                    required
                />

                <TextField
                    label="Vagas"
                    type="number"
                    min={1}
                    step={1}
                    value={capacity}
                    onChange={(event) => setCapacity(event.target.value)}
                    required
                />

                <Button type="submit" loading={saving}>
                    Criar horário
                </Button>
            </form>
        </Modal>
    );
}
