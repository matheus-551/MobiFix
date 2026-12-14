"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Loader2, MessageCircle, Minus, RotateCcw, Send, ShieldAlert, User, X } from "lucide-react";
import { LogoMark } from "@/shared/components/LogoMark";
import { getFriendlyError } from "@/shared/lib/api/http";
import { useClient } from "../../context/ClientContext";
import {
  triageProblem,
  type TriageCandidate,
  type TriageRequest,
  type TriageResult,
} from "../../services/assistantService";
import type { CatalogItem } from "../../types";
import { AssistantProviderCard } from "./AssistantProviderCard";

const MAX_LENGTH = 500;
const STORAGE_KEY = "mobifix:assistente:conversa";
const GREETING =
  "Olá! Sou o assistente do MobiFix. Conte o que está acontecendo com o seu veículo (carro, moto, van, caminhão ou ônibus) e eu indico o serviço e os prestadores mais bem avaliados.";

type WindowState = "closed" | "open" | "minimized";

type ChatItem =
  | { id: number; kind: "user"; text: string }
  | { id: number; kind: "assistant"; result: TriageResult }
  | { id: number; kind: "error"; text: string };

/** O que o servidor precisa lembrar entre as mensagens (a API não guarda estado da conversa). */
interface Context {
  message: string;
  especialidadeId?: number;
  tipoVeiculoId?: number;
  /** `true` quando a última pergunta do assistente foi "qual é o tipo do veículo?". */
  waitingVehicle: boolean;
}

interface Saved {
  items: ChatItem[];
  nextId: number;
  context: Context | null;
}

function loadSaved(): Saved | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(data: Saved) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Sem armazenamento disponível: a conversa continua só em memória.
  }
}

function Bubble({ from, children }: { from: "user" | "assistant"; children: ReactNode }) {
  const isUser = from === "user";
  return (
    <div className={`flex items-end gap-2 ${isUser ? "flex-row-reverse" : ""}`}>
      {isUser ? (
        <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-800 text-white">
          <User className="h-3.5 w-3.5" />
        </span>
      ) : (
        <LogoMark size={28} />
      )}
      <div
        className={`max-w-[85%] space-y-2.5 rounded-2xl px-3.5 py-2.5 text-sm ${
          isUser
            ? "rounded-br-sm bg-orange-500 text-white"
            : "rounded-bl-sm border border-gray-100 bg-white text-gray-800 shadow-sm"
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function OptionButton({ children, disabled, onClick }: { children: ReactNode; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-full border border-orange-300 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function AssistantAnswer({
  result,
  active,
  busy,
  onChooseSpecialty,
  onChooseVehicle,
}: {
  result: TriageResult;
  /** Só a última resposta mostra botões clicáveis. */
  active: boolean;
  busy: boolean;
  onChooseSpecialty: (candidate: TriageCandidate) => void;
  onChooseVehicle: (vehicle: CatalogItem) => void;
}) {
  const questions = result.acao === "CONFIRMAR" ? result.candidatas.flatMap((candidate) => candidate.perguntas) : [];
  const disabled = busy || !active;

  return (
    <>
      {result.alerta && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border-2 border-red-300 bg-red-50 p-3 text-red-900">
          <ShieldAlert aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide">Alerta de segurança</p>
            <p className="mt-0.5 text-xs">{result.alerta}</p>
          </div>
        </div>
      )}
      <p>{result.mensagem}</p>
      {result.acao === "CONFIRMAR" && questions.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-xs text-gray-600">
          {questions.slice(0, 4).map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ul>
      )}
      {(result.acao === "CONFIRMAR" || result.acao === "ESCOLHER") && (
        <div className="flex flex-wrap gap-2">
          {result.candidatas.map((candidate) => (
            <OptionButton key={candidate.especialidadeId} disabled={disabled} onClick={() => onChooseSpecialty(candidate)}>
              {candidate.nome}
            </OptionButton>
          ))}
        </div>
      )}
      {result.acao === "INFORMAR_VEICULO" && (
        <div className="flex flex-wrap gap-2">
          {result.opcoesVeiculo.map((vehicle) => (
            <OptionButton key={vehicle.id} disabled={disabled} onClick={() => onChooseVehicle(vehicle)}>
              {vehicle.nome}
            </OptionButton>
          ))}
        </div>
      )}
    </>
  );
}

export function FloatingAssistant() {
  const { profile } = useClient();
  const uf = profile?.state ?? "";
  const [windowState, setWindowState] = useState<WindowState>("closed");
  const [items, setItems] = useState<ChatItem[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const nextId = useRef(1);
  const context = useRef<Context | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Recupera a conversa da sessão (sobrevive a recarregar a página, não a fechar a aba).
  useEffect(() => {
    const saved = loadSaved();
    if (!saved) return;
    nextId.current = saved.nextId;
    context.current = saved.context;
    queueMicrotask(() => setItems(saved.items));
  }, []);

  useEffect(() => {
    save({ items, nextId: nextId.current, context: context.current });
  }, [items, busy]);

  useEffect(() => {
    if (windowState === "open") endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [items.length, busy, windowState]);

  useEffect(() => {
    if (windowState === "open") inputRef.current?.focus();
  }, [windowState]);

  // Esc minimiza o chat quando ele está aberto.
  useEffect(() => {
    if (windowState !== "open") return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setWindowState("minimized");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [windowState]);

  const push = useCallback((item: DistributiveOmit<ChatItem, "id">) => {
    const id = nextId.current++;
    setItems((current) => [...current, { ...item, id } as ChatItem]);
  }, []);

  async function ask(request: Omit<TriageRequest, "uf">, next: Context) {
    setBusy(true);
    try {
      const result = await triageProblem({ ...request, uf: uf || undefined });
      context.current = {
        message: next.message,
        // Guarda o que o servidor já entendeu para não perguntar de novo.
        tipoVeiculoId: result.veiculo?.id ?? next.tipoVeiculoId,
        especialidadeId:
          result.acao === "INFORMAR_VEICULO" || result.acao === "RECOMENDAR" || result.acao === "SEM_PRESTADORES"
            ? (result.candidatas[0]?.especialidadeId ?? next.especialidadeId)
            : undefined,
        waitingVehicle: result.acao === "INFORMAR_VEICULO",
      };
      push({ kind: "assistant", result });
    } catch (error) {
      push({ kind: "error", text: getFriendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = text.trim();
    if (!message || busy) return;
    setText("");
    push({ kind: "user", text: message });

    const previous = context.current;
    const next: Context =
      previous?.waitingVehicle
        ? // Resposta à pergunta "qual é o veículo?": junta com o problema já descrito.
          { ...previous, message: `${previous.message} ${message}`.slice(0, MAX_LENGTH), waitingVehicle: false }
        : { message, waitingVehicle: false };

    await ask(
      {
        message: next.message,
        especialidadeId: next.especialidadeId,
        tipoVeiculoId: next.tipoVeiculoId,
      },
      next,
    );
  }

  async function handleChooseSpecialty(candidate: TriageCandidate) {
    if (busy || !context.current) return;
    push({ kind: "user", text: candidate.nome });
    const next: Context = { ...context.current, especialidadeId: candidate.especialidadeId, waitingVehicle: false };
    await ask({ message: next.message, especialidadeId: candidate.especialidadeId, tipoVeiculoId: next.tipoVeiculoId }, next);
  }

  async function handleChooseVehicle(vehicle: CatalogItem) {
    if (busy || !context.current) return;
    push({ kind: "user", text: vehicle.nome });
    const next: Context = { ...context.current, tipoVeiculoId: vehicle.id, waitingVehicle: false };
    await ask({ message: next.message, especialidadeId: next.especialidadeId, tipoVeiculoId: vehicle.id }, next);
  }

  function handleReset() {
    if (busy) return;
    setItems([]);
    context.current = null;
    nextId.current = 1;
    save({ items: [], nextId: 1, context: null });
  }

  const lastAssistantId = [...items].reverse().find((item) => item.kind === "assistant")?.id;
  const lastItemId = items.length > 0 ? items[items.length - 1].id : undefined;

  if (windowState === "closed") {
    return (
      <button
        type="button"
        onClick={() => setWindowState("open")}
        aria-label="Abrir o assistente do MobiFix"
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-orange-500 shadow-lg ring-4 ring-white transition hover:scale-105 hover:bg-orange-600 focus:outline-none focus-visible:ring-orange-300 sm:bottom-6 sm:right-6"
      >
        <MessageCircle aria-hidden className="pointer-events-none h-8 w-8 text-white" />
        {items.length > 0 && (
          <span aria-hidden className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
        )}
      </button>
    );
  }

  if (windowState === "minimized") {
    return (
      <div
        role="region"
        aria-label="Assistente do MobiFix (minimizado)"
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-50 flex w-[calc(100vw-2rem)] max-w-xs items-center gap-2 rounded-full bg-[#1e2127] py-1.5 pl-2 pr-2 text-white shadow-lg sm:bottom-6 sm:right-6"
      >
        <button
          type="button"
          onClick={() => setWindowState("open")}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          aria-label="Restaurar o assistente"
        >
          <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-500">
            <MessageCircle className="h-4 w-4 text-white" />
          </span>
          <span className="truncate text-sm font-semibold">Assistente MobiFix</span>
        </button>
        <button
          type="button"
          onClick={() => setWindowState("closed")}
          aria-label="Fechar o assistente"
          className="rounded-full p-1.5 text-gray-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <section
      role="dialog"
      aria-label="Chat com o assistente do MobiFix"
      className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-[#f5f6f8] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-2xl sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100dvh-3rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:border-gray-200 sm:p-0"
    >
      <header className="flex items-center gap-2.5 bg-[#1e2127] px-3 py-2.5 text-white">
        <LogoMark size={36} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-bold">Assistente MobiFix</h2>
          <p className="truncate text-[11px] text-gray-300">Triagem do problema e prestadores bem avaliados</p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          disabled={busy || items.length === 0}
          aria-label="Nova conversa"
          title="Nova conversa"
          className="rounded-lg p-2 text-gray-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 disabled:opacity-40"
        >
          <RotateCcw aria-hidden className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setWindowState("minimized")}
          aria-label="Minimizar o assistente"
          title="Minimizar"
          className="rounded-lg p-2 text-gray-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <Minus aria-hidden className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setWindowState("closed")}
          aria-label="Fechar o assistente"
          title="Fechar"
          className="rounded-lg p-2 text-gray-300 hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3 py-4" aria-live="polite">
        <Bubble from="assistant">
          <p>{GREETING}</p>
          <p className="text-xs text-gray-500">
            Eu só oriento a especialidade: não faço diagnóstico nem informo preços. Os prestadores e as avaliações vêm do
            cadastro do MobiFix.
          </p>
        </Bubble>

        {items.map((item) => {
          if (item.kind === "user") {
            return (
              <Bubble key={item.id} from="user">
                <p className="whitespace-pre-wrap break-words">{item.text}</p>
              </Bubble>
            );
          }
          if (item.kind === "error") {
            return (
              <p key={item.id} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {item.text}
              </p>
            );
          }
          const providers = item.result.prestadores;
          return (
            <div key={item.id} className="space-y-2.5">
              <Bubble from="assistant">
                <AssistantAnswer
                  result={item.result}
                  active={item.id === lastAssistantId && item.id === lastItemId}
                  busy={busy}
                  onChooseSpecialty={handleChooseSpecialty}
                  onChooseVehicle={handleChooseVehicle}
                />
              </Bubble>
              {providers.length > 0 && (
                <ol className="space-y-2.5 pl-9" aria-label="Prestadores recomendados">
                  {providers.map((provider, index) => (
                    <li key={provider.id}>
                      <AssistantProviderCard provider={provider} position={index + 1} />
                    </li>
                  ))}
                </ol>
              )}
            </div>
          );
        })}

        {busy && (
          <Bubble from="assistant">
            <p className="flex items-center gap-2 text-gray-500" role="status">
              <Loader2 aria-hidden className="h-4 w-4 animate-spin" />
              Analisando o problema…
            </p>
          </Bubble>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-gray-200 bg-white p-3">
        <label htmlFor="floating-assistant-message" className="sr-only">
          Descreva o problema do veículo
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="floating-assistant-message"
            ref={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
            maxLength={MAX_LENGTH}
            rows={1}
            disabled={busy}
            placeholder="Ex.: minha moto furou o pneu"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2 text-base text-gray-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:bg-gray-50 sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !text.trim()}
            aria-label="Enviar mensagem"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white transition hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-orange-300"
          >
            {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Send aria-hidden className="h-4 w-4" />}
          </button>
        </div>
        <p className="mt-1 text-right text-[11px] text-gray-400">
          {text.length}/{MAX_LENGTH}
        </p>
      </form>
    </section>
  );
}

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
