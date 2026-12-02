"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { routes } from "@/routes";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { useAsync } from "@/shared/hooks/useAsync";
import { getFriendlyError } from "@/shared/lib/api/http";
import { ConfirmDialog } from "../components/feedback/Dialogs";
import { useToast } from "../components/feedback/ToastContext";
import { EmptyState, ErrorState, LoadingBlock } from "../components/StateViews";
import { StarInput } from "../components/StarRating";
import { useClient } from "../context/ClientContext";
import { getClientAppointment } from "../services/appointmentService";
import { deleteReview, getAppointmentReview, saveReview } from "../services/reviewService";
import type { ClientAppointment, ProviderReview } from "../types";

function ReviewForm({
  appointment,
  review,
}: {
  appointment: ClientAppointment;
  review: ProviderReview | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [notes, setNotes] = useState<Record<number, number>>(() =>
    Object.fromEntries(review?.services.map((service) => [service.specialtyId, service.rating]) ?? []),
  );
  const [comment, setComment] = useState(review?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const services =
    review?.services.map((service) => ({ id: service.specialtyId, name: service.name })) ??
    appointment.specialtyIds.map((id, index) => ({
      id,
      name: appointment.specialtyNames[index] ?? "Serviço",
    }));
  const valid = rating > 0 && services.every((service) => notes[service.id] > 0);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !valid) return;
    setBusy(true);
    setError(null);
    try {
      await saveReview(
        {
          agendamentoId: appointment.id,
          notaGeral: rating,
          comentario: comment,
          servicos: services.map((service) => ({ especialidadeId: service.id, nota: notes[service.id] })),
        },
        review?.id,
      );
      showToast(review ? "Avaliação atualizada." : "Avaliação enviada.");
      router.push(routes.clientAppointments);
    } catch (failure) {
      setError(getFriendlyError(failure));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!review || busy) return;
    setBusy(true);
    setError(null);
    try {
      await deleteReview(review.id);
      showToast("Avaliação excluída.");
      router.push(routes.clientAppointments);
    } catch (failure) {
      setError(getFriendlyError(failure));
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <>
      <form onSubmit={submit} className="mx-auto max-w-2xl space-y-6 rounded-2xl bg-white p-6 shadow-sm">
        <header className="space-y-2">
          <h1 className="text-xl font-bold">{review ? "Editar avaliação" : "Avaliar atendimento"}</h1>
          <p className="text-sm text-gray-600">
            {appointment.providerName} · {appointment.date.split("-").reverse().join("/")}
          </p>
          <p className="text-sm text-gray-500">
            Conte como foi o atendimento. As notas e o comentário serão públicos; evite dados pessoais, placas
            e contatos.
          </p>
        </header>
        {error && <Alert tone="error">{error}</Alert>}
        <fieldset disabled={busy} className="space-y-3 rounded-xl border border-gray-200 p-4">
          <legend className="px-2 font-semibold">Nota geral do atendimento</legend>
          <StarInput value={rating} onChange={setRating} disabled={busy} />
        </fieldset>
        <div className="space-y-4">
          <h2 className="font-semibold">Nota de cada serviço realizado</h2>
          {services.map((service) => (
            <fieldset
              key={service.id}
              disabled={busy}
              className="space-y-3 rounded-xl border border-gray-200 p-4"
            >
              <legend className="px-2 text-sm font-semibold">{service.name}</legend>
              <StarInput
                value={notes[service.id] ?? 0}
                onChange={(value) => setNotes((current) => ({ ...current, [service.id]: value }))}
                disabled={busy}
              />
            </fieldset>
          ))}
        </div>
        <label className="block space-y-2 text-sm font-semibold" htmlFor="review-comment">
          <span>Comentário (opcional)</span>
          <textarea
            id="review-comment"
            rows={5}
            maxLength={1000}
            value={comment}
            disabled={busy}
            onChange={(event) => setComment(event.target.value)}
            className="w-full rounded-lg border border-gray-300 p-3 font-normal focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
            placeholder="Como foi o serviço e o atendimento?"
          />
          <span className="block text-right text-xs font-normal text-gray-500">{comment.length}/1000</span>
        </label>
        {!valid && (
          <p className="text-sm text-gray-500">Selecione a nota geral e uma nota para cada serviço.</p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={!valid} loading={busy} className="sm:w-auto">
            {review ? "Salvar alterações" : "Enviar avaliação"}
          </Button>
          {review && (
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => setConfirming(true)}
              className="sm:w-auto"
            >
              Excluir avaliação
            </Button>
          )}
        </div>
        <Link
          href={routes.clientAppointments}
          className="inline-block text-sm font-semibold text-gray-600 hover:underline"
        >
          Voltar aos agendamentos
        </Link>
      </form>
      {confirming && (
        <ConfirmDialog
          title="Excluir avaliação?"
          description="A avaliação e suas notas serão removidas."
          confirmLabel="Excluir avaliação"
          onConfirm={remove}
          onCancel={() => setConfirming(false)}
          loading={busy}
        />
      )}
    </>
  );
}

export default function ReviewPage() {
  const params = useSearchParams();
  const { uid } = useClient();
  const id = params.get("agendamento") ?? "";
  const result = useAsync(
    async () => {
      const appointment = await getClientAppointment(id);
      if (!appointment || appointment.status !== "completed") return null;
      return { appointment, review: await getAppointmentReview(id) };
    },
    `review-form:${uid}:${id}`,
    uid !== "" && id !== "",
  );

  if (!id) return <EmptyState title="Selecione um atendimento concluído em Meus agendamentos" />;
  if (result.loading) return <LoadingBlock label="Carregando atendimento..." />;
  if (result.error) return <ErrorState message={getFriendlyError(result.error)} onRetry={result.reload} />;
  if (!result.data) return <EmptyState title="Atendimento concluído não encontrado" />;
  return (
    <ReviewForm key={`${result.data.appointment.id}:${result.data.review?.id ?? "new"}`} {...result.data} />
  );
}
