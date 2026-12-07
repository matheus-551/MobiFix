/**
 * Rotas `GET` que a API libera sem autenticação (ver `SecurityConfiguration` do backend).
 * Nelas o front NÃO envia o ID Token: a API responde 401/503 a qualquer requisição que traga um token
 * que ela não consiga validar, mesmo em rota pública. `/prestadores/me/**` continua protegida.
 */
const PUBLIC_GET_PATHS: readonly RegExp[] = [
    /^\/tipos-veiculo$/,
    /^\/especialidades$/,
    /^\/avaliacoes\/resumos$/,
    /^\/prestadores\/(?!me(?:\/|$))[^/]+\/avaliacoes(?:\/resumo)?$/,
    /^\/prestadores$/,
    /^\/prestadores\/(?!me(?:\/|$))[^/]+$/,
    /^\/prestadores\/(?!me(?:\/|$))[^/]+\/(?:horarios|foto)$/,
];

/** `path` relativo a `/api/v1`, sem a query string. */
export function isPublicApiRequest(method: string, path: string): boolean {
    if (method === "POST" && path === "/autenticacao/senha/recuperar")
        return true;

    return (
        method === "GET" &&
        PUBLIC_GET_PATHS.some((pattern) => pattern.test(path))
    );
}
