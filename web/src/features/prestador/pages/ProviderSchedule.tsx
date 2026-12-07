"use client";

import { useState } from "react";
import { Pencil, Plus, LockKeyhole, LockKeyholeOpen } from "lucide-react";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { getFriendlyError } from "@/shared/lib/api/http";
import { useAsync } from "@/shared/hooks/useAsync";
import {
    EmptyState,
    ErrorState,
    LoadingBlock,
} from "@/features/cliente/components/StateViews";
import { fetchApiAppointments } from "@/features/cliente/services/appointmentService";
import {
    formatDateBr,
    formatTime,
    isFuture,
    parseIsoDate,
    todayIso,
    toIsoDate,
} from "@/features/cliente/utils/dates";
import { MonthlyCalendar } from "../components/MonthlyCalendar";
import { CreateSlotForm } from "../components/CreateSlotForm";
import { SlotEditor } from "../components/SlotEditor";
import { PageTitle } from "../components/ProviderUi";
import { listMySlots, updateSlot } from "../services/providerApiService";
import type { ApiSlot } from "../types";

export default function ProviderSchedule() {
    const [month, setMonth] = useState(() => todayIso().slice(0, 7));

    const [selected, setSelected] = useState(todayIso);

    const [creating, setCreating] = useState(false);

    const [editing, setEditing] = useState<ApiSlot | null>(null);

    const [busy, setBusy] = useState<string | null>(null);

    const [feedback, setFeedback] = useState<{
        tone: "success" | "error";
        text: string;
    } | null>(null);

    const first = parseIsoDate(`${month}-01`);

    const last = toIsoDate(
        new Date(first.getFullYear(), first.getMonth() + 1, 0),
    );

    const query = useAsync(async () => {
        const [slots, appointments] = await Promise.all([
            listMySlots(`${month}-01`, last),
            fetchApiAppointments(),
        ]);

        const reserved = new Map<string, number>();

        appointments
            .filter(
                (item) =>
                    item.status === "PENDENTE" || item.status === "CONFIRMADO",
            )
            .forEach((item) => {
                reserved.set(
                    item.horarioId,
                    (reserved.get(item.horarioId) ?? 0) + 1,
                );
            });

        return { slots, reserved };
    }, month);

    const available = new Set(
        query.data?.slots
            .filter(
                (slot) =>
                    !slot.bloqueado &&
                    isFuture(slot.data, slot.horaInicio) &&
                    slot.capacidadeTotal >
                        (query.data!.reserved.get(slot.id) ?? 0),
            )
            .map((slot) => slot.data),
    );

    const daySlots =
        query.data?.slots
            .filter((slot) => slot.data === selected)
            .sort((a, b) => a.horaInicio.localeCompare(b.horaInicio)) ?? [];

    async function toggle(slot: ApiSlot) {
        if (busy) return;

        setBusy(slot.id);
        setFeedback(null);

        try {
            await updateSlot(slot.id, slot.capacidadeTotal, !slot.bloqueado);
            query.reload();
            setFeedback({
                tone: "success",
                text: slot.bloqueado
                    ? "Horário liberado."
                    : "Horário bloqueado. As reservas existentes foram preservadas.",
            });
        } catch (failure) {
            setFeedback({ tone: "error", text: getFriendlyError(failure) });
        } finally {
            setBusy(null);
        }
    }

    function saved(date: string) {
        setCreating(false);
        setEditing(null);
        setSelected(date);
        setMonth(date.slice(0, 7));
        query.reload();
        setFeedback({ tone: "success", text: "Horário salvo." });
    }

    return (
        <>
            <PageTitle title="Agenda e disponibilidade" />

            {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

            <div className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(300px,390px)_1fr]">
                <MonthlyCalendar
                    month={month}
                    selected={selected}
                    available={available}
                    onSelect={setSelected}
                    onMonth={(value) => {
                        setMonth(value);
                        setSelected(`${value}-01`);
                        setFeedback(null);
                    }}
                />

                <section
                    className="space-y-4"
                    aria-label="Horários do dia selecionado"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Horários de {formatDateBr(selected)}
                        </h2>

                        <Button
                            onClick={() => setCreating(true)}
                            disabled={busy !== null}
                        >
                            <Plus aria-hidden className="mr-2 h-4 w-4" />
                            Criar horário
                        </Button>
                    </div>

                    {query.loading ? (
                        <LoadingBlock />
                    ) : query.error ? (
                        <ErrorState
                            message={getFriendlyError(query.error)}
                            onRetry={query.reload}
                        />
                    ) : !daySlots.length ? (
                        <EmptyState title="Nenhum horário neste dia">
                            Selecione outra data ou crie um novo horário.
                        </EmptyState>
                    ) : (
                        daySlots.map((slot) => {
                            const reservations =
                                query.data?.reserved.get(slot.id) ?? 0;

                            const free = Math.max(
                                0,
                                slot.capacidadeTotal - reservations,
                            );

                            const future = isFuture(slot.data, slot.horaInicio);

                            return (
                                <article
                                    key={slot.id}
                                    className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-xl font-semibold text-gray-900">
                                            {formatTime(slot.horaInicio)}
                                        </h3>

                                        <span
                                            className={`rounded-full px-3 py-1 text-xs font-medium ${slot.bloqueado ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                                        >
                                            {slot.bloqueado
                                                ? "Bloqueado"
                                                : "Liberado"}
                                        </span>
                                    </div>

                                    <p className="text-sm text-gray-600">
                                        {free} vaga(s) livre(s) · {reservations}{" "}
                                        reserva(s) · Capacidade:{" "}
                                        {slot.capacidadeTotal}
                                    </p>

                                    {future ? (
                                        <div className="flex flex-wrap gap-3">
                                            <Button
                                                variant="secondary"
                                                disabled={busy !== null}
                                                onClick={() => setEditing(slot)}
                                            >
                                                <Pencil
                                                    aria-hidden
                                                    className="mr-2 h-4 w-4"
                                                />
                                                Editar horário e vagas
                                            </Button>

                                            <Button
                                                variant={
                                                    slot.bloqueado
                                                        ? "secondary"
                                                        : "danger"
                                                }
                                                loading={busy === slot.id}
                                                disabled={busy !== null}
                                                onClick={() =>
                                                    void toggle(slot)
                                                }
                                            >
                                                {slot.bloqueado ? (
                                                    <LockKeyholeOpen
                                                        aria-hidden
                                                        className="mr-2 h-4 w-4"
                                                    />
                                                ) : (
                                                    <LockKeyhole
                                                        aria-hidden
                                                        className="mr-2 h-4 w-4"
                                                    />
                                                )}
                                                {slot.bloqueado
                                                    ? "Liberar"
                                                    : "Bloquear"}
                                            </Button>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-gray-500">
                                            Horário passado, disponível para
                                            consulta.
                                        </p>
                                    )}
                                </article>
                            );
                        })
                    )}
                </section>
            </div>

            {creating && (
                <CreateSlotForm
                    date={selected}
                    onClose={() => setCreating(false)}
                    onSaved={saved}
                />
            )}

            {editing && (
                <SlotEditor
                    slot={editing}
                    onClose={() => setEditing(null)}
                    onSaved={saved}
                />
            )}
        </>
    );
}
