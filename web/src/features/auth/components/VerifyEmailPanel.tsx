"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { Alert } from "@/shared/components/Alert";
import { Button } from "@/shared/components/Button";
import { ApiError, getFriendlyError } from "@/shared/lib/api/http";
import { useAuth } from "../hooks/useAuth";
import {
  confirmVerificationCode,
  getVerificationStatus,
  resendVerificationEmail,
  signOutUser,
  type VerificationStatus,
} from "../services/authService";

type Feedback = { tone: "error" | "success" | "info"; text: string } | null;

interface VerifyEmailPanelProps {
  onVerified: () => void;
  onLeave: () => void;
  emailDispatch?: Promise<boolean>;
}

export function VerifyEmailPanel({ onVerified, onLeave, emailDispatch }: VerifyEmailPanelProps) {
  const { user, emailVerified, refresh } = useAuth();
  const uid = user?.uid ?? "";
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(Boolean(emailDispatch));
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(
    emailDispatch ? { tone: "info", text: "Enviando o código de verificação..." } : null,
  );
  const [now, setNow] = useState(() => Date.now());
  const [retryAt, setRetryAt] = useState(0);
  const busy = useRef(false);
  const notified = useRef(false);
  const waitUntil = Math.max(retryAt, status?.reenviarEm ? Date.parse(status.reenviarEm) : 0);
  const waitSeconds = Math.max(0, Math.ceil((waitUntil - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!uid) return;
    let active = true;
    async function load() {
      if (emailDispatch) {
        const sent = await emailDispatch;
        if (!active) return;
        setSending(false);
        setFeedback(
          sent
            ? { tone: "success", text: "Código enviado. Confira também a caixa de spam." }
            : {
                tone: "error",
                text: "Sua conta foi criada, mas o envio não foi confirmado. Tente solicitar outro código.",
              },
        );
      }
      try {
        const result = await getVerificationStatus();
        if (active) {
          setStatus(result);
          if (result.verificado) await refresh();
        }
      } catch (error) {
        if (active) setFeedback({ tone: "error", text: getFriendlyError(error) });
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [uid, emailDispatch, refresh]);

  useEffect(() => {
    if (emailVerified && !notified.current) {
      notified.current = true;
      onVerified();
    }
  }, [emailVerified, onVerified]);

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current || code.length !== 6) return;
    busy.current = true;
    setChecking(true);
    setFeedback(null);
    try {
      await confirmVerificationCode(code);
      await refresh();
    } catch (error) {
      setFeedback({ tone: "error", text: getFriendlyError(error) });
    } finally {
      busy.current = false;
      setChecking(false);
    }
  }

  async function send() {
    if (busy.current || sending || waitSeconds > 0) return;
    busy.current = true;
    setSending(true);
    setFeedback(null);
    try {
      const result = await resendVerificationEmail();
      setStatus(result);
      setCode("");
      setRetryAt(0);
      setNow(Date.now());
      if (result.verificado) await refresh();
      else
        setFeedback({
          tone: "success",
          text: "Enviamos um novo código, válido por 10 minutos. O anterior deixou de valer.",
        });
    } catch (error) {
      if (error instanceof ApiError && error.retryAfterSeconds > 0) {
        setRetryAt(Date.now() + error.retryAfterSeconds * 1000);
        setNow(Date.now());
      }
      setFeedback({ tone: "error", text: getFriendlyError(error) });
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  async function leave() {
    try {
      await signOutUser();
      onLeave();
    } catch (error) {
      setFeedback({ tone: "error", text: getFriendlyError(error) });
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-500">
          <MailCheck aria-hidden className="h-6 w-6" />
        </span>
        <h2 className="text-base font-bold text-gray-900">Verifique seu e-mail</h2>
        <p className="mt-2 text-sm text-gray-600">
          Digite o código de seis dígitos enviado para <strong className="break-all">{user?.email}</strong>.
        </p>
        <p className="mt-1 text-xs text-gray-500">
          O código vale por 10 minutos. Confira também a caixa de spam.
        </p>
      </div>
      {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}
      <form onSubmit={confirm} className="space-y-4">
        <label htmlFor="verification-code" className="block text-sm font-semibold text-gray-700">
          Código de verificação
        </label>
        <input
          id="verification-code"
          name="verificationCode"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          value={code}
          disabled={checking || sending}
          onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))}
          className="h-12 w-full rounded-lg border border-gray-300 px-4 text-center text-2xl tracking-[0.4em] focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
        />
        <Button
          type="submit"
          loading={checking}
          loadingLabel="Verificando..."
          disabled={sending || code.length !== 6 || !uid}
        >
          Confirmar e-mail
        </Button>
      </form>
      <Button
        variant="secondary"
        onClick={() => void send()}
        loading={sending}
        loadingLabel="Enviando..."
        disabled={checking || waitSeconds > 0 || !uid}
      >
        {waitSeconds > 0
          ? `Solicitar outro código (${waitSeconds}s)`
          : status?.expiraEm
            ? "Reenviar código"
            : "Enviar código"}
      </Button>
      <Button variant="ghost" onClick={() => void leave()} disabled={checking || sending}>
        Sair / usar outra conta
      </Button>
    </div>
  );
}
