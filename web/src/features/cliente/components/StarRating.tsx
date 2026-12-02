"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";
import type { RatingSummary } from "../types";

/** Cinco estrelas somente leitura (arredonda para a estrela inteira mais próxima). */
export function StarRow({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  const filled = Math.round(value);
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`Nota ${value.toFixed(1)} de 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`${className} ${n <= filled ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
        />
      ))}
    </span>
  );
}

/** Nota média + quantidade, ou aviso de que ainda não há avaliações. */
export function RatingLine({ rating, loading }: { rating?: RatingSummary; loading?: boolean }) {
  if (loading) return <span className="h-4 w-28 animate-pulse rounded bg-gray-100" aria-hidden />;
  if (!rating) return <span className="text-xs text-gray-400">Avaliações indisponíveis</span>;
  if (rating.count === 0 || rating.average === null)
    return <span className="text-xs text-gray-400">Ainda sem avaliações</span>;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star aria-hidden className="h-4 w-4 fill-amber-400 text-amber-400" />
      <strong className="font-bold text-gray-900">{rating.average.toFixed(1)}</strong>
      <span className="text-xs text-gray-400">
        ({rating.count} {rating.count === 1 ? "avaliação" : "avaliações"})
      </span>
    </span>
  );
}

export function StarInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const groupId = useId();
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <div className="flex justify-center gap-1.5">
      {[1, 2, 3, 4, 5].map((note) => (
        <label
          key={note}
          htmlFor={`${groupId}-${note}`}
          onMouseEnter={() => setHover(note)}
          onMouseLeave={() => setHover(0)}
          className="cursor-pointer rounded p-1 has-focus-visible:ring-2 has-focus-visible:ring-orange-400"
        >
          <input
            id={`${groupId}-${note}`}
            type="radio"
            name={groupId}
            value={note}
            checked={value === note}
            onChange={() => onChange(note)}
            disabled={disabled}
            aria-label={`${note} ${note === 1 ? "estrela" : "estrelas"}`}
            className="sr-only"
          />
          <Star
            aria-hidden
            className={`h-8 w-8 transition ${note <= shown ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
          />
        </label>
      ))}
    </div>
  );
}
