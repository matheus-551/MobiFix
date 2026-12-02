"use client";

import { useAsync } from "@/shared/hooks/useAsync";
import { getFriendlyError } from "@/shared/lib/api/http";
import { ProviderCard } from "@/features/cliente/components/ProviderCard";
import { EmptyState, ErrorState, LoadingBlock } from "@/features/cliente/components/StateViews";
import { getProviderRatings } from "@/features/cliente/services/reviewService";
import { searchProviders } from "@/features/cliente/services/providerService";

export function FeaturedProviders() {
  const { data, error, loading, reload } = useAsync(() => searchProviders({}, 0, 3), "home-providers");

  const ratings = useAsync(
    () => getProviderRatings((data?.content ?? []).map((provider) => provider.id)),
    `featured-ratings:${data?.content.map((provider) => provider.id).join(",")}`,
    data !== null,
  );

  if (loading) return <LoadingBlock label="Carregando prestadores..." />;
  if (error) return <ErrorState message={getFriendlyError(error)} onRetry={reload} />;
  if (!data?.content.length) return <EmptyState title="Ainda não há prestadores disponíveis." />;

  return (
    <div className="grid gap-6 md:grid-cols-3">
      {data.content.map((provider) => (
        <ProviderCard
          key={provider.id}
          provider={provider}
          rating={ratings.data?.[provider.id]}
          ratingLoading={ratings.loading}
        />
      ))}
    </div>
  );
}
