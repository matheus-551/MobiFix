export function getApiOrigin(): string {
  const origin = new URL(process.env.API_URL ?? "http://localhost:8080");

  if (
    !["http:", "https:"].includes(origin.protocol) ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash ||
    origin.username ||
    origin.password
  ) {
    throw new Error("API_URL deve conter somente a origem da API, sem credenciais, caminho ou parâmetros.");
  }

  if (
    process.env.VERCEL &&
    (origin.protocol !== "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname))
  ) {
    throw new Error("Configure API_URL com o endereço HTTPS público da API na Vercel.");
  }

  return origin.origin;
}
