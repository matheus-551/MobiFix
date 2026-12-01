/** Datas da agenda são `yyyy-MM-dd` (LocalDate da API); nunca passam por UTC para não mudar de dia. */

export function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayIso(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function formatTime(value: string): string {
  return value.slice(0, 5);
}

export function formatDateBr(value: string): string {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

/** "Hoje, 15/10/2026", "Amanhã, 16/10/2026" ou apenas a data. */
export function formatRelativeDate(value: string): string {
  const today = parseIsoDate(todayIso());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  if (value === toIsoDate(today)) return `Hoje, ${formatDateBr(value)}`;
  if (value === toIsoDate(tomorrow)) return `Amanhã, ${formatDateBr(value)}`;
  return formatDateBr(value);
}

export function monthLabel(year: number, monthIndex: number): string {
  const name = new Intl.DateTimeFormat("pt-BR", { month: "long" }).format(new Date(year, monthIndex, 1));
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

export function isFuture(date: string, time: string): boolean {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  const now = `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}`;
  const slot = `${date}T${time.length === 5 ? `${time}:00` : time.slice(0, 8)}`;
  return slot > now;
}
