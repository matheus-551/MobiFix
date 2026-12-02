import { ApiError, apiRequest } from "@/shared/lib/api/http";
import type { ProviderReview, RatingSummary, ReviewPage, ReviewSummary } from "../types";

interface ApiReview {
  id: string;
  agendamentoId: string | null;
  prestadorId: string;
  notaGeral: number;
  comentario: string | null;
  dataAtendimento: string;
  servicos: { especialidadeId: number; nome: string; nota: number }[];
  criadoEm: string;
}

export interface ReviewInput {
  agendamentoId: string;
  notaGeral: number;
  comentario: string;
  servicos: { especialidadeId: number; nota: number }[];
}

function toReview(item: ApiReview): ProviderReview {
  return {
    id: item.id,
    appointmentId: item.agendamentoId ?? "",
    providerId: item.prestadorId,
    clientName: "Cliente verificado",
    rating: item.notaGeral,
    comment: item.comentario ?? "",
    serviceDate: item.dataAtendimento,
    services: item.servicos.map((service) => ({
      specialtyId: service.especialidadeId,
      name: service.nome,
      rating: service.nota,
    })),
    createdAt: new Date(item.criadoEm),
  };
}

export async function fetchReviewPage(path: string, page = 0): Promise<ReviewPage> {
  const result = await apiRequest<{
    content: ApiReview[];
    totalElements: number;
    number: number;
    size: number;
  }>(path, { query: { page, size: 20 } });
  return { ...result, content: result.content.map(toReview) };
}

export function listProviderReviews(providerId: string, page = 0): Promise<ReviewPage> {
  return fetchReviewPage(`/prestadores/${encodeURIComponent(providerId)}/avaliacoes`, page);
}

export function getReviewSummary(providerId: string): Promise<ReviewSummary> {
  return apiRequest(`/prestadores/${encodeURIComponent(providerId)}/avaliacoes/resumo`);
}

export async function getProviderRatings(ids: string[]): Promise<Record<string, RatingSummary>> {
  if (ids.length === 0) return {};
  const summaries = await apiRequest<Record<string, { mediaGeral: number | null; quantidade: number }>>(
    "/avaliacoes/resumos",
    {
      query: { prestadorIds: [...new Set(ids)].join(",") },
    },
  );
  return Object.fromEntries(
    Object.entries(summaries).map(([id, summary]) => [
      id,
      { average: summary.mediaGeral, count: summary.quantidade },
    ]),
  );
}

export async function getAppointmentReview(appointmentId: string): Promise<ProviderReview | null> {
  try {
    return toReview(
      await apiRequest<ApiReview>(`/avaliacoes/agendamento/${encodeURIComponent(appointmentId)}`),
    );
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function saveReview(input: ReviewInput, id?: string): Promise<ProviderReview> {
  const item = await apiRequest<ApiReview>(id ? `/avaliacoes/${encodeURIComponent(id)}` : "/avaliacoes", {
    method: id ? "PUT" : "POST",
    body: input,
  });
  return toReview(item);
}

export function deleteReview(id: string): Promise<void> {
  return apiRequest(`/avaliacoes/${encodeURIComponent(id)}`, { method: "DELETE" });
}
