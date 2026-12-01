"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { apiRequest } from "@/shared/lib/api/http";

export const PHOTO_CHANGED = "mobifix:photo-changed";

export function ProfileAvatar({
  name,
  providerId,
  className = "h-16 w-16",
}: {
  name: string;
  providerId?: string;
  className?: string;
}) {
  const { user } = useAuth();
  const [version, setVersion] = useState(0);
  const [photo, setPhoto] = useState<{ key: string; url: string } | null>(null);
  const path = providerId ? `/prestadores/${encodeURIComponent(providerId)}/foto` : "/usuarios/me/foto";
  const key = `${path}:${providerId ? "public" : user?.uid}:${version}`;

  useEffect(() => {
    const refresh = () => setVersion((current) => current + 1);
    window.addEventListener(PHOTO_CHANGED, refresh);
    return () => window.removeEventListener(PHOTO_CHANGED, refresh);
  }, []);

  useEffect(() => {
    if (!providerId && !user) return;
    let active = true;
    let objectUrl: string | undefined;
    const controller = new AbortController();
    void apiRequest<Blob>(path, { responseType: "blob", signal: controller.signal })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPhoto({ key, url: objectUrl });
      })
      .catch(() => {
        if (active) setPhoto(null);
      });
    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [key, path, providerId, user]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-orange-100 font-bold text-orange-700 ${className}`}
    >
      {photo?.key === key ? (
        <Image src={photo.url} alt={`Foto de ${name}`} fill unoptimized className="object-cover" />
      ) : (
        <span aria-label={name}>{name.trim().charAt(0).toUpperCase() || "?"}</span>
      )}
    </span>
  );
}
