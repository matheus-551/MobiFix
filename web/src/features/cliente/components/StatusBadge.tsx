import { isFuture } from "../utils/dates";
import type { AppointmentStatus } from "../types";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
    requested: "Pendente",
    confirmed: "Confirmado",
    completed: "Concluído",
    cancelled: "Cancelado",
};

const STATUS_STYLE: Record<AppointmentStatus, string> = {
    requested: "bg-amber-50 text-amber-700",
    confirmed: "bg-blue-50 text-blue-700",
    completed: "bg-green-50 text-green-700",
    cancelled: "bg-red-50 text-red-700",
};

export function StatusBadge({
    status,
    date,
    time,
}: {
    status: AppointmentStatus;
    date?: string;
    time?: string;
}) {
    const overdue =
        status === "requested" && date && time && !isFuture(date, time);
    return (
        <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[status]}`}
        >
            {overdue ? "Pendente — horário ultrapassado" : STATUS_LABEL[status]}
        </span>
    );
}
