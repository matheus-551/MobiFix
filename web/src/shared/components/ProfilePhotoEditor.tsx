"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ApiError, apiRequest, getFriendlyError } from "@/shared/lib/api/http";
import { ProfileAvatar, PHOTO_CHANGED } from "./ProfileAvatar";
import { Button } from "./Button";
import { Alert } from "./Alert";

async function preparePhoto(file: File): Promise<Blob> {
  if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new ApiError(400, "Selecione uma foto JPG ou PNG de até 10 MB.");
  }
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new ApiError(400, "Não foi possível preparar a foto.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size <= 1024 * 1024) resolve(blob);
          else reject(new ApiError(400, "Não foi possível reduzir a foto para até 1 MB."));
        },
        "image/jpeg",
        0.85,
      ),
    );
  } finally {
    image.close();
  }
}

export function ProfilePhotoEditor({ name }: { name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ error: boolean; message: string } | null>(null);

  async function change(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const image = await preparePhoto(file);
      const body = new FormData();
      body.append("arquivo", image, "perfil.jpg");
      await apiRequest<void>("/usuarios/me/foto", { method: "PUT", body });
      window.dispatchEvent(new Event(PHOTO_CHANGED));
      setFeedback({ error: false, message: "Foto atualizada." });
    } catch (error) {
      setFeedback({ error: true, message: getFriendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest<void>("/usuarios/me/foto", { method: "DELETE" });
      window.dispatchEvent(new Event(PHOTO_CHANGED));
      setFeedback({ error: false, message: "Foto removida." });
    } catch (error) {
      setFeedback({ error: true, message: getFriendlyError(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h2 className="text-base font-bold text-gray-900">Foto de perfil</h2>
      <div className="flex flex-wrap items-center gap-4">
        <ProfileAvatar name={name} className="h-20 w-20 text-2xl" />
        <div className="space-y-2">
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => void change(event)}
            hidden
            aria-label="Selecionar foto de perfil"
          />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => input.current?.click()} disabled={busy}>
              Selecionar foto
            </Button>
            <Button variant="danger" onClick={() => void remove()} disabled={busy}>
              Remover foto
            </Button>
          </div>
          <p className="text-xs text-gray-500">JPG ou PNG. A imagem será otimizada para até 1 MB.</p>
        </div>
      </div>
      {feedback && <Alert tone={feedback.error ? "error" : "success"}>{feedback.message}</Alert>}
    </section>
  );
}
