"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ChevronDown, MapPin, MessageSquareQuote, Star } from "lucide-react";
import { routes } from "@/routes";
import type { RecommendedProvider } from "../../services/assistantService";

function formatAverage(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

function formatDate(value: string | null): string {
  if (!value) return "";
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : "";
}

/** Cartão compacto de prestador para o chat: nota, quantidade, especialidades, veículos e comentários reais. */
export function AssistantProviderCard({ provider, position }: { provider: RecommendedProvider; position: number }) {
  const [showComments, setShowComments] = useState(false);
  const commentsId = useId();
  const rated = provider.quantidadeAvaliacoes > 0 && provider.mediaGeral !== null;
  const count = provider.quantidadeAvaliacoes;

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-3 text-left shadow-sm">
      <header className="flex items-start gap-2">
        <span
          aria-hidden
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-600"
        >
          {position}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-gray-900">{provider.nome}</h3>
          {rated ? (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-gray-600">
              <Star aria-hidden className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <strong className="text-sm text-gray-900">{formatAverage(provider.mediaGeral ?? 0)}</strong>
              <span>
                ({count} {count === 1 ? "avaliação" : "avaliações"})
              </span>
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-gray-400">Ainda sem avaliações</p>
          )}
        </div>
      </header>

      <dl className="mt-2 space-y-1.5 text-xs">
        <div>
          <dt className="font-semibold text-gray-700">Especialidades</dt>
          <dd>
            <ul className="mt-0.5 flex flex-wrap gap-1">
              {provider.especialidades.map((item) => (
                <li key={item.id} className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-600">
                  {item.nome}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-gray-700">Atende</dt>
          <dd>
            <ul className="mt-0.5 flex flex-wrap gap-1">
              {provider.tiposVeiculo.map((item) => (
                <li key={item.id} className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] text-orange-700">
                  {item.nome}
                </li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>

      <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
        <MapPin aria-hidden className="h-3.5 w-3.5" />
        {provider.cidade}, {provider.uf}
      </p>

      {provider.comentarios.length > 0 && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setShowComments((current) => !current)}
            aria-expanded={showComments}
            aria-controls={commentsId}
            className="inline-flex items-center gap-1 rounded text-xs font-semibold text-orange-600 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            <MessageSquareQuote aria-hidden className="h-3.5 w-3.5" />
            {showComments ? "Ocultar comentários" : `Ver comentários (${provider.comentarios.length})`}
            <ChevronDown aria-hidden className={`h-3.5 w-3.5 transition ${showComments ? "rotate-180" : ""}`} />
          </button>
          {showComments && (
            <ul id={commentsId} className="mt-1.5 space-y-1.5">
              {provider.comentarios.map((comment, index) => (
                <li key={`${index}-${comment.data ?? ""}`} className="rounded-lg bg-gray-50 px-2.5 py-1.5">
                  <p className="text-xs text-gray-700">“{comment.texto}”</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-400">
                    <Star aria-hidden className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {comment.nota}/5
                    {comment.data && <span>· {formatDate(comment.data)}</span>}
                    <span>· cliente verificado</span>
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Link
        href={`${routes.clientProvider}?id=${encodeURIComponent(provider.id)}`}
        className="mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-orange-500 px-3 text-xs font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
      >
        Ver perfil, avaliações e agendar
      </Link>
    </article>
  );
}
