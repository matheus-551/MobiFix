export const SESSION_MS = 5 * 60 * 60 * 1000;

export function vencimentoSessao(authTime: string): number {
  const inicio = Date.parse(authTime);
  return Number.isFinite(inicio) ? inicio + SESSION_MS : 0;
}

export function sessaoExpirada(authTime: string, agora = Date.now()): boolean {
  const inicio = Date.parse(authTime);
  return (
    !Number.isFinite(inicio) ||
    inicio > agora + 60_000 ||
    agora >= vencimentoSessao(authTime)
  );
}
