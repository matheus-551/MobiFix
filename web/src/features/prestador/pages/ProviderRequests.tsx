"use client";

import { Modal } from "@/features/cliente/components/Modal";
import { Button } from "@/shared/components/Button";
import { useState } from "react";
import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { routes } from "@/routes";
import { Alert } from "@/shared/components/Alert";
import { useAsync } from "@/shared/hooks/useAsync";
import { ApiError, getFriendlyError } from "@/shared/lib/api/http";
import { ConfirmDialog } from "@/features/cliente/components/feedback/Dialogs";
import {
    EmptyState,
    ErrorState,
    LoadingBlock,
} from "@/features/cliente/components/StateViews";
import { StatusBadge } from "@/features/cliente/components/StatusBadge";
import { formatRelativeDate } from "@/features/cliente/utils/dates";
import { PageTitle } from "../components/ProviderUi";
import { useProvider } from "../context/ProviderContext";
import {
    approveAppointment,
    completeAppointment,
    declineAppointment,
    listProviderAppointments,
} from "../services/providerAppointmentService";
import type { ProviderAppointment } from "../types";

const TABS = [
    { id: "requested", label: "Pendentes" },
    { id: "confirmed", label: "Aprovadas" },
    { id: "cancelled", label: "Recusadas" },
] as const;

type TabId = (typeof TABS)[number]["id"];
type Feedback = { tone: "success" | "error"; text: string } | null;

const ACTION =
    "rounded-md border px-2.5 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-not-allowed disabled:opacity-50";

export default function ProviderRequests() {
    const { uid } = useProvider();
    const [details, setDetails] = useState<ProviderAppointment | null>(null);
    const [tab, setTab] = useState<TabId>("requested");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [toDecline, setToDecline] = useState<ProviderAppointment | null>(
        null,
    );
    const [feedback, setFeedback] = useState<Feedback>(null);

    // GET /agendamentos/me (prestador): todos os agendamentos recebidos.
    const appointments = useAsync(
        listProviderAppointments,
        `provider-appointments:${uid}`,
        uid !== "",
    );
    const list = appointments.data ?? [];
    const countOf = (id: TabId) =>
        list.filter((item) => item.status === id).length;
    const visible = list.filter((item) => item.status === tab);
    if (tab === "cancelled") visible.reverse();

    async function run(
        item: ProviderAppointment,
        action: () => Promise<void>,
        success: string,
    ) {
        if (busyId) return;
        setBusyId(item.id);
        setFeedback(null);
        try {
            await action();
            setFeedback({ tone: "success", text: success });
            appointments.reload();
        } catch (error) {
            setFeedback({ tone: "error", text: getFriendlyError(error) });
        } finally {
            setBusyId(null);
            setToDecline(null);
        }
    }

    const notFound =
        appointments.error instanceof ApiError &&
        appointments.error.status === 404;

    function actionsFor(item: ProviderAppointment) {
        const busy = busyId === item.id;
        if (item.status === "requested") {
            return (
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                            void run(
                                item,
                                () => approveAppointment(item.id),
                                "Solicitação aprovada.",
                            )
                        }
                        className={`${ACTION} border-green-600 bg-green-600 text-white hover:bg-green-700`}
                    >
                        {busy ? "Aguarde..." : "Aprovar"}
                    </button>
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => setToDecline(item)}
                        className={`${ACTION} border-red-600 bg-red-600 text-white hover:bg-red-700`}
                    >
                        Recusar
                    </button>
                </div>
            );
        }
        if (item.status === "confirmed") {
            return (
                <div className="flex items-center justify-end gap-2">
                    <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() =>
                            void run(
                                item,
                                () => completeAppointment(item.id),
                                "Atendimento concluído.",
                            )
                        }
                        className={`${ACTION} inline-flex items-center gap-1.5 border-orange-500 bg-orange-500 text-white hover:border-orange-600 hover:bg-orange-600`}
                    >
                        <CircleCheck aria-hidden className="h-4 w-4" />
                        {busy ? "Aguarde..." : "Concluir"}
                    </button>
                    {
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => setToDecline(item)}
                            className={`${ACTION} border-red-600 bg-red-600 text-white hover:bg-red-700`}
                        >
                            Cancelar
                        </button>
                    }
                </div>
            );
        }
        return <span className="text-xs text-gray-400">—</span>;
    }

    return (
        <>
            <PageTitle title="Solicitações de Agendamento" />
            {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}

            <div
                role="group"
                aria-label="Situação das solicitações"
                className="flex flex-wrap gap-2"
            >
                {TABS.map(({ id, label }) => (
                    <button
                        key={id}
                        type="button"
                        aria-pressed={tab === id}
                        onClick={() => setTab(id)}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                            tab === id
                                ? "bg-orange-500 text-white"
                                : "bg-white text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                        {label}
                        <span className="ml-1.5 opacity-80">
                            {appointments.data ? countOf(id) : "–"}
                        </span>
                    </button>
                ))}
            </div>

            {appointments.loading && (
                <LoadingBlock label="Carregando solicitações..." />
            )}
            {notFound && (
                <Alert tone="info">
                    Seu cadastro ainda não existe na API. Complete o seu perfil
                    em{" "}
                    <Link
                        href={routes.providerProfile}
                        className="font-semibold underline"
                    >
                        Meu Perfil
                    </Link>{" "}
                    para receber solicitações.
                </Alert>
            )}
            {appointments.error !== null && !notFound && (
                <ErrorState
                    message={getFriendlyError(appointments.error)}
                    onRetry={appointments.reload}
                />
            )}
            {appointments.data && visible.length === 0 && (
                <EmptyState title="Nenhuma solicitação para exibir">
                    {tab === "requested"
                        ? "As solicitações dos clientes aparecerão aqui para aprovação ou recusa."
                        : tab === "confirmed"
                          ? "Os agendamentos aprovados aparecerão aqui."
                          : "As solicitações recusadas ou canceladas aparecerão aqui."}
                </EmptyState>
            )}
            {visible.length > 0 && (
                <section
                    className="rounded-2xl bg-white p-4 shadow-sm sm:p-6"
                    aria-label="Solicitações"
                >
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[56rem] text-left text-sm">
                            <thead>
                                <tr className="border-b border-gray-100 text-xs font-semibold text-gray-500">
                                    <th scope="col" className="px-3 py-2">
                                        Cliente / Veículo
                                    </th>
                                    <th scope="col" className="px-3 py-2">
                                        Serviços
                                    </th>
                                    <th scope="col" className="px-3 py-2">
                                        Data / Horário
                                    </th>
                                    <th scope="col" className="px-3 py-2">
                                        Solicitado em
                                    </th>
                                    <th scope="col" className="px-3 py-2">
                                        Status
                                    </th>
                                    <th
                                        scope="col"
                                        className="px-3 py-2 text-right"
                                    >
                                        Ações
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {visible.map((item) => (
                                    <tr key={item.id}>
                                        <td className="px-3 py-3">
                                            <p className="font-semibold text-gray-900">
                                                {item.clientName}
                                            </p>
                                            <p className="text-xs text-gray-600">
                                                {item.vehicleType} ·{" "}
                                                {item.vehicleModel}
                                            </p>
                                        </td>
                                        <td className="px-3 py-3 font-semibold text-gray-900">
                                            {item.specialtyName}
                                        </td>
                                        <td className="px-3 py-3 text-gray-700">
                                            {formatRelativeDate(item.date)}
                                            <span className="block text-xs text-gray-400">
                                                às {item.time}
                                            </span>
                                        </td>
                                        <td className="px-3 py-3 text-gray-600">
                                            {item.createdAt
                                                ? new Intl.DateTimeFormat(
                                                      "pt-BR",
                                                  ).format(item.createdAt)
                                                : "—"}
                                        </td>
                                        <td className="px-3 py-3">
                                            <StatusBadge
                                                status={item.status}
                                                date={item.date}
                                                time={item.time}
                                            />
                                        </td>
                                        <td className="px-3 py-3">
                                            <div className="flex flex-col items-end gap-2">
                                                <button
                                                    type="button"
                                                    className={`${ACTION} border-blue-200 bg-blue-50 text-blue-800`}
                                                    onClick={() =>
                                                        setDetails(item)
                                                    }
                                                >
                                                    Ver detalhes
                                                </button>
                                                {actionsFor(item)}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {details && (
                <Modal
                    title="Detalhes da solicitação"
                    onClose={() => setDetails(null)}
                >
                    <dl className="space-y-4 text-sm">
                        {[
                            ["Cliente", details.clientName],
                            ["Tipo de veículo", details.vehicleType],
                            ["Modelo", details.vehicleModel],
                            ["Serviços", details.specialtyName],
                            [
                                "Data e horário",
                                `${formatRelativeDate(details.date)} às ${details.time}`,
                            ],
                        ].map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-gray-500">{label}</dt>
                                <dd className="font-semibold text-gray-900">
                                    {value}
                                </dd>
                            </div>
                        ))}
                        <div>
                            <dt className="text-gray-500">Status</dt>
                            <dd>
                                <StatusBadge
                                    status={details.status}
                                    date={details.date}
                                    time={details.time}
                                />
                            </dd>
                        </div>
                        <div>
                            <dt className="text-gray-500">
                                Descrição do problema
                            </dt>
                            <dd className="whitespace-pre-wrap text-gray-900">
                                {details.description || "Não informada."}
                            </dd>
                        </div>
                    </dl>
                    <div className="mt-6">
                        <Button
                            variant="secondary"
                            onClick={() => setDetails(null)}
                        >
                            Fechar
                        </Button>
                    </div>
                </Modal>
            )}

            {toDecline && (
                <ConfirmDialog
                    title={
                        toDecline.status === "requested"
                            ? "Deseja recusar esta solicitação?"
                            : "Deseja cancelar este agendamento?"
                    }
                    description={
                        <>
                            {toDecline.specialtyName} em{" "}
                            {formatRelativeDate(toDecline.date)} às{" "}
                            {toDecline.time}. Esta ação não poderá ser desfeita.
                        </>
                    }
                    confirmLabel={
                        toDecline.status === "requested"
                            ? "Recusar"
                            : "Cancelar agendamento"
                    }
                    loadingLabel="Aguarde..."
                    loading={busyId === toDecline.id}
                    onConfirm={() =>
                        void run(
                            toDecline,
                            () => declineAppointment(toDecline.id),
                            toDecline.status === "requested"
                                ? "Solicitação recusada."
                                : "Agendamento cancelado.",
                        )
                    }
                    onCancel={() => setToDecline(null)}
                />
            )}
        </>
    );
}
