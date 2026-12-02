"use client";

import { useEffect, useRef, useState } from "react";
import { lookupCep, type AddressValues } from "@/shared/services/addressService";

export function useCepLookup(cep: string, onFound: (address: Partial<AddressValues>) => void) {
  const callback = useRef(onFound);
  const previous = useRef(cep.replace(/\D/g, ""));
  const [status, setStatus] = useState<{ cep: string; message: string; error: boolean } | null>(null);
  const digits = cep.replace(/\D/g, "");

  useEffect(() => {
    callback.current = onFound;
  });

  useEffect(() => {
    if (previous.current === digits) return;
    previous.current = digits;
    if (digits.length !== 8) return;

    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    const timer = setTimeout(async () => {
      setStatus({ cep: digits, message: "Consultando CEP...", error: false });
      timeout = setTimeout(() => {
        setStatus({
          cep: digits,
          message: "A consulta demorou para responder. Preencha o endereço manualmente.",
          error: true,
        });
        controller.abort();
      }, 10_000);
      try {
        const address = await lookupCep(digits, controller.signal);
        if (!controller.signal.aborted) {
          callback.current(address);
          setStatus({
            cep: digits,
            message: "Endereço preenchido. Confira o número e o complemento.",
            error: false,
          });
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setStatus({
            cep: digits,
            message: error instanceof Error ? error.message : "Consulta indisponível. Preencha manualmente.",
            error: true,
          });
      } finally {
        clearTimeout(timeout);
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [digits]);

  return status?.cep === digits ? status : null;
}
