"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
    formatDateBr,
    monthLabel,
    parseIsoDate,
    toIsoDate,
} from "@/features/cliente/utils/dates";

interface Props {
    month: string;
    selected: string;
    available: Set<string>;
    onMonth: (month: string) => void;
    onSelect: (date: string) => void;
}

export function MonthlyCalendar({
    month,
    selected,
    available,
    onMonth,
    onSelect,
}: Props) {
    const first = parseIsoDate(`${month}-01`);

    const total = new Date(
        first.getFullYear(),
        first.getMonth() + 1,
        0,
    ).getDate();

    const cells = Array.from({ length: first.getDay() + total }, (_, index) => {
        const day = index - first.getDay() + 1;

        return day < 1
            ? null
            : toIsoDate(new Date(first.getFullYear(), first.getMonth(), day));
    });

    function change(offset: number) {
        onMonth(
            toIsoDate(
                new Date(first.getFullYear(), first.getMonth() + offset, 1),
            ).slice(0, 7),
        );
    }

    return (
        <section
            className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-6"
            aria-label="Calendário mensal"
        >
            <div className="mb-5 flex items-center justify-between">
                <button
                    type="button"
                    aria-label="Mês anterior"
                    onClick={() => change(-1)}
                    className="rounded-lg p-2 hover:bg-gray-100"
                >
                    <ChevronLeft aria-hidden className="h-5 w-5" />
                </button>

                <h2
                    className="font-semibold capitalize text-gray-900"
                    aria-live="polite"
                >
                    {monthLabel(first.getFullYear(), first.getMonth())}
                </h2>

                <button
                    type="button"
                    aria-label="Próximo mês"
                    onClick={() => change(1)}
                    className="rounded-lg p-2 hover:bg-gray-100"
                >
                    <ChevronRight aria-hidden className="h-5 w-5" />
                </button>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                    (day) => (
                        <span
                            key={day}
                            className="pb-2 text-center text-xs font-medium text-gray-500"
                        >
                            {day}
                        </span>
                    ),
                )}

                {cells.map((date, index) =>
                    date ? (
                        <button
                            key={date}
                            type="button"
                            onClick={() => onSelect(date)}
                            aria-pressed={date === selected}
                            aria-label={`${formatDateBr(date)} — ${available.has(date) ? "Com vagas" : "Sem vagas livres"}`}
                            className={`aspect-square rounded-xl text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${available.has(date) ? "bg-orange-500 text-white hover:bg-orange-600" : "bg-gray-100 text-gray-600 hover:bg-gray-200"} ${date === selected ? "ring-2 ring-gray-900 ring-offset-2" : ""}`}
                        >
                            {Number(date.slice(-2))}
                        </button>
                    ) : (
                        <span key={`empty-${index}`} />
                    ),
                )}
            </div>

            <p className="mt-5 flex flex-wrap gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-orange-500" />
                    Com vagas
                </span>
                <span className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded bg-gray-100" />
                    Sem vagas livres
                </span>
            </p>
        </section>
    );
}
