"use client";

import { useState } from "react";
import { Button } from "@/shared/components/Button";
import { useAsync } from "@/shared/hooks/useAsync";
import { getFriendlyError } from "@/shared/lib/api/http";
import { listProviderReviews, getReviewSummary } from "../services/reviewService";
import { listMyReviewPage, getMyReviewSummary } from "@/features/prestador/services/providerReviewService";
import { EmptyState, ErrorState, LoadingBlock } from "./StateViews";
import { StarRow } from "./StarRating";

export function ReviewsPanel({ providerId }: { providerId?: string }) {
  const [page, setPage] = useState(0);
  const summary = useAsync(
    () => (providerId ? getReviewSummary(providerId) : getMyReviewSummary()),
    `review-summary:${providerId ?? "me"}`,
  );
  const reviews = useAsync(
    () => (providerId ? listProviderReviews(providerId, page) : listMyReviewPage(page)),
    `reviews:${providerId ?? "me"}:${page}`,
  );

  return (
    <section aria-label="Avaliações de atendimentos" className="space-y-5">
      {summary.loading && <LoadingBlock label="Carregando notas..." />}
      {Boolean(summary.error) && (
        <ErrorState message={getFriendlyError(summary.error)} onRetry={summary.reload} />
      )}
      {summary.data && (
        <div className="space-y-4 rounded-xl border border-gray-100 bg-white p-5">
          <h2 className="text-lg font-bold">Avaliação dos atendimentos</h2>
          <p className="text-sm text-gray-600">
            {summary.data.mediaGeral === null
              ? "Ainda sem avaliações"
              : `${summary.data.mediaGeral.toFixed(1)} de 5 · ${summary.data.quantidade} avaliações`}
          </p>
          <div className="grid gap-2 sm:grid-cols-5" aria-label="Distribuição das notas gerais">
            {[5, 4, 3, 2, 1].map((nota) => (
              <p key={nota} className="rounded-lg bg-gray-50 p-2 text-sm">
                {nota} ★ · {summary.data?.distribuicao[String(nota)] ?? 0}
              </p>
            ))}
          </div>
          {summary.data.servicos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {summary.data.servicos.map((servico) => (
                <div key={servico.especialidadeId} className="rounded-lg bg-orange-50 p-3">
                  <h3 className="font-semibold">{servico.nome}</h3>
                  <p className="text-sm text-gray-600">
                    {servico.media.toFixed(1)} de 5 · {servico.quantidade} avaliações do serviço
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {reviews.loading && <LoadingBlock label="Carregando avaliações..." />}
      {Boolean(reviews.error) && (
        <ErrorState message={getFriendlyError(reviews.error)} onRetry={reviews.reload} />
      )}
      {reviews.data?.totalElements === 0 && <EmptyState title="Nenhum atendimento avaliado ainda" />}
      {reviews.data?.content.map((review) => (
        <article
          key={review.id}
          className="space-y-3 rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">{review.clientName}</h3>
            <StarRow value={review.rating} />
          </div>
          <p className="text-xs text-gray-500">
            Atendimento concluído em {review.serviceDate.split("-").reverse().join("/")}
          </p>
          {review.comment && (
            <p className="whitespace-pre-wrap break-words text-sm text-gray-700">{review.comment}</p>
          )}
          <ul className="flex flex-wrap gap-2">
            {review.services.map((service) => (
              <li key={service.specialtyId} className="rounded bg-gray-50 px-3 py-2 text-xs">
                {service.name}: {service.rating} de 5
              </li>
            ))}
          </ul>
        </article>
      ))}
      {reviews.data && reviews.data.totalElements > reviews.data.size && (
        <nav aria-label="Páginas de avaliações" className="flex items-center justify-between gap-3">
          <Button
            type="button"
            disabled={page === 0 || reviews.loading}
            onClick={() => setPage((current) => current - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm">
            Página {page + 1} de {Math.ceil(reviews.data.totalElements / reviews.data.size)}
          </span>
          <Button
            type="button"
            disabled={(page + 1) * reviews.data.size >= reviews.data.totalElements || reviews.loading}
            onClick={() => setPage((current) => current + 1)}
          >
            Próxima
          </Button>
        </nav>
      )}
    </section>
  );
}
