import { apiRequest } from "@/shared/lib/api/http";
import { fetchReviewPage } from "@/features/cliente/services/reviewService";
import type { ProviderReview, ReviewSummary } from "@/features/cliente/types";

export function listMyReviewPage(page = 0) {
  return fetchReviewPage("/prestadores/me/avaliacoes", page);
}

export function getMyReviewSummary(): Promise<ReviewSummary> {
  return apiRequest("/prestadores/me/avaliacoes/resumo");
}

export async function listMyReviews(): Promise<ProviderReview[]> {
  const reviews: ProviderReview[] = [];
  for (let page = 0; page < 250; page += 1) {
    const result = await listMyReviewPage(page);
    reviews.push(...result.content);
    if (reviews.length >= result.totalElements) return reviews;
    if (result.content.length === 0) break;
  }
  throw new Error("Não foi possível carregar o histórico completo de avaliações.");
}
