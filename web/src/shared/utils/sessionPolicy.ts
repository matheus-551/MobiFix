export const SESSION_DURATION_MS = 5 * 60 * 60 * 1000;
export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou após cinco horas. Entre novamente para continuar.";

export function sessionExpiresAt(authTime: string): number {
  const loginAt = Date.parse(authTime);
  return Number.isFinite(loginAt) ? loginAt + SESSION_DURATION_MS : 0;
}

export function isSessionExpired(authTime: string, now = Date.now()): boolean {
  const loginAt = Date.parse(authTime);
  return !Number.isFinite(loginAt) || loginAt > now + 60_000 || now >= sessionExpiresAt(authTime);
}
