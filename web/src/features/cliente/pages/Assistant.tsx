"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Bot, Send, ShieldAlert, User } from "lucide-react";
import { routes } from "@/routes";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { getFriendlyError } from "@/shared/lib/api/http";
import { useClient } from "../context/ClientContext";
import { ProviderCard } from "../components/ProviderCard";
import { EmptyState, LINK_BUTTON_SECONDARY } from "../components/StateViews";
import { triageProblem, type TriageCandidate, type TriageResult } from "../services/assistantService";
import { searchProviders } from "../services/providerService";
import { getProviderRatings } from "../services/reviewService";
import type { PublicProvider, RatingSummary } from "../types";

const MAX_LENGTH = 500;
const PROVIDERS_PER_ANSWER = 5;

type ChatItem =
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "triage"; result: TriageResult }
  | {
      id: number;
      kind: "providers";
      specialty: TriageCandidate | null;
      providers: PublicProvider[];
      ratings: Record<string, RatingSummary>;
    }
  | { id: number; kind: "error"; text: string };

async function loadRatings(providers: PublicProvider[]): Promise<Record<string, RatingSummary>> {
  try {
    return await getProviderRatings(providers.map((provider) => provider.id));
  } catch {
    // Avaliações são opcionais: o cartão do prestador funciona sem elas.
    return {};
  }
}

function SafetyAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 text-red-900">
      <ShieldAlert aria-hidden className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
      <div>
        <p className="text-sm font-extrabold uppercase tracking-wide">Alerta de segurança</p>
        <p className="mt-1 text-sm">{message}</p>
      </div>
    </div>
  );
}

function Bubble({ from, children }: { from: "user" | "assistant"; children: ReactNode }) {
  const isUser = from === "user";
  return (
    <div className={`flex items-start gap-2 ${isUser ? "flex-row-reverse" : ""}`}>
      <span
        aria-hidden
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          isUser ? "bg-gray-800 text-white" : "bg-orange-100 text-orange-600"
        }`}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </span>
      <div
        className={`max-w-[85%] space-y-3 rounded-2xl px-4 py-3 text-sm ${
          isUser ? "bg-orange-500 text-white" : "border border-gray-100 bg-white text-gray-800 shadow-sm"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function CandidateButtons({
  candidates,
  disabled,
  onChoose,
}: {
  candidates: TriageCandidate[];
  disabled: boolean;
  onChoose: (candidate: TriageCandidate) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {candidates.map((candidate) => (
        <Button
          key={candidate.especialidadeId}
          variant="secondary"
          className="h-9! w-auto! px-3!"
          disabled={disabled}
          onClick={() => onChoose(candidate)}
        >
          {candidate.nome}
          {candidate.confianca > 0 && ` (${Math.round(candidate.confianca * 100)}%)`}
        </Button>
      ))}
    </div>
  );
}

function TriageAnswer({
  result,
  busy,
  onChoose,
}: {
  result: TriageResult;
  busy: boolean;
  onChoose: (candidate: TriageCandidate) => void;
}) {
  const first = result.candidatas[0];
  const questions = result.acao === "CONFIRMAR" ? result.candidatas.flatMap((candidate) => candidate.perguntas) : [];

  return (
    <>
      {result.alerta && <SafetyAlert message={result.alerta} />}
      {result.acao === "RECOMENDAR" && first && (
        <p>
          Pelo que você descreveu, o serviço indicado é <strong>{first.nome}</strong>. Estes são os prestadores
          cadastrados no MobiFix:
        </p>
      )}
      {result.acao === "CONFIRMAR" && (
        <>
          <p>Não tenho certeza. Qual destas especialidades se parece mais com o seu problema?</p>
          {questions.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-gray-600">
              {questions.slice(0, 4).map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ul>
          )}
          <CandidateButtons candidates={result.candidatas} disabled={busy} onChoose={onChoose} />
        </>
      )}
      {result.acao === "ESCOLHER" && (
        <>
          <p>Não consegui identificar o problema só pelo texto. Escolha a especialidade que mais combina:</p>
          <CandidateButtons candidates={result.candidatas} disabled={busy} onChoose={onChoose} />
        </>
      )}
    </>
  );
}

export default function Assistant() {
  const { profile } = useClient();
  const uf = profile?.state ?? "";
  const [items, setItems] = useState<ChatItem[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items.length]);

  function push(item: DistributiveOmit<ChatItem, "id">) {
    const id = nextId.current++;
    setItems((current) => [...current, { ...item, id } as ChatItem]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText("");
    setBusy(true);
    push({ kind: "user", text: message });
    try {
      const result = await triageProblem(message, uf || undefined);
      push({ kind: "triage", result });
      if (result.acao === "RECOMENDAR") {
        const ratings = await loadRatings(result.prestadores);
        push({ kind: "providers", specialty: result.candidatas[0] ?? null, providers: result.prestadores, ratings });
      }
    } catch (error) {
      push({ kind: "error", text: getFriendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleChoose(candidate: TriageCandidate) {
    if (busy) return;
    setBusy(true);
    push({ kind: "user", text: candidate.nome });
    try {
      // Mesmo endpoint de busca da tela de prestadores: nada é inventado pelo assistente.
      const page = await searchProviders(
        { especialidadeId: candidate.especialidadeId, uf: uf || undefined },
        0,
        PROVIDERS_PER_ANSWER,
      );
      const ratings = await loadRatings(page.content);
      push({ kind: "providers", specialty: candidate, providers: page.content, ratings });
    } catch (error) {
      push({ kind: "error", text: getFriendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Assistente de triagem</h1>
        <p className="mt-1 text-sm text-gray-500">
          Descreva o problema do veículo e indicamos a especialidade e os prestadores cadastrados.
        </p>
      </header>

      <section aria-label="Conversa com o assistente" aria-live="polite" className="space-y-4">
        <Bubble from="assistant">
          <p>Olá! Conte o que está acontecendo com o seu veículo (carro, moto, van, caminhão ou ônibus).</p>
          <p className="text-xs text-gray-500">
            Eu apenas oriento a especialidade. Não faço diagnóstico e não informo preços ou disponibilidade: os
            prestadores mostrados vêm do cadastro do MobiFix.
          </p>
        </Bubble>

        {items.map((item) => {
          if (item.kind === "user") {
            return (
              <Bubble key={item.id} from="user">
                <p>{item.text}</p>
              </Bubble>
            );
          }
          if (item.kind === "error") {
            return (
              <Alert key={item.id} tone="error">
                {item.text}
              </Alert>
            );
          }
          if (item.kind === "triage") {
            return (
              <Bubble key={item.id} from="assistant">
                <TriageAnswer result={item.result} busy={busy} onChoose={handleChoose} />
              </Bubble>
            );
          }
          return (
            <div key={item.id} className="space-y-3">
              {item.providers.length === 0 ? (
                <EmptyState title={`Nenhum prestador de ${item.specialty?.nome ?? "esta especialidade"} encontrado`}>
                  {uf ? `Ainda não há cadastros em ${uf} para esta especialidade.` : "Ainda não há cadastros."}
                  {item.specialty && (
                    <>
                      {" "}
                      <Link
                        href={`${routes.clientResults}?especialidadeId=${item.specialty.especialidadeId}`}
                        className={`${LINK_BUTTON_SECONDARY} mt-3`}
                      >
                        Buscar em todo o Brasil
                      </Link>
                    </>
                  )}
                </EmptyState>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2">
                  {item.providers.map((provider) => (
                    <ProviderCard key={provider.id} provider={provider} rating={item.ratings[provider.id]} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <div ref={endRef} />
      </section>

      <form onSubmit={handleSubmit} className="sticky bottom-0 space-y-2 rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
        <label htmlFor="assistant-message" className="sr-only">
          Descreva o problema do veículo
        </label>
        <textarea
          id="assistant-message"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={MAX_LENGTH}
          rows={3}
          disabled={busy}
          placeholder="Ex.: meu carro faz barulho quando passo em buracos"
          className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:bg-gray-50"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-gray-400">
            {text.length}/{MAX_LENGTH}
          </span>
          <div className="w-40">
            <Button type="submit" loading={busy} loadingLabel="Analisando..." disabled={!text.trim()}>
              <Send aria-hidden className="h-4 w-4" />
              Enviar
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
