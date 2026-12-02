"use client";

import { LoadingBlock, ErrorState } from "@/features/cliente/components/StateViews";
import { ReviewsPanel } from "@/features/cliente/components/ReviewsPanel";
import { PageTitle } from "../components/ProviderUi";
import { useProvider } from "../context/ProviderContext";

export default function ProviderReviews() {
  const { profile, loaded, error, reloadProfile } = useProvider();

  if (!loaded) return <LoadingBlock label="Carregando perfil..." />;
  if (error) return <ErrorState message={error} onRetry={reloadProfile} />;

  return (
    <>
      <PageTitle title="Avaliações dos atendimentos" />
      {profile?.professionalProfileId ? (
        <ReviewsPanel key={profile.professionalProfileId} />
      ) : (
        <p className="text-sm text-gray-600">
          Complete seu perfil profissional para acompanhar as avaliações.
        </p>
      )}
    </>
  );
}
