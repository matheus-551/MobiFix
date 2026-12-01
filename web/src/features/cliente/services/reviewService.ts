import type { ProviderReview, RatingSummary } from "../types";

export const REVIEWS_UNAVAILABLE_MESSAGE = "Avaliações ainda não estão disponíveis nesta versão.";

export async function listProviderReviews(): Promise<ProviderReview[]> {
  return [];
}

export function summarize(reviews: readonly { rating: number }[]): RatingSummary | null {
  if (reviews.length === 0) return null;
  return { average: reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length, count: reviews.length };
}

export async function getProviderRatings(): Promise<Record<string, RatingSummary>> {
  return {};
}

export async function listReviewedAppointmentIds(): Promise<string[]> {
  return [];
}

export async function hasReview(): Promise<boolean> {
  return false;
}
