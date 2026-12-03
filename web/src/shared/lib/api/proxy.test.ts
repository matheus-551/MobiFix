import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { isPublicApiRequest } from "./publicRoutes";
import { proxyApiRequest } from "./proxy";

const originalFetch = globalThis.fetch;
const originalOrigin = process.env.API_URL;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalOrigin === undefined) delete process.env.API_URL;
  else process.env.API_URL = originalOrigin;
});

test("encaminha corpo e token sem cookies ou Origin do navegador", async () => {
  process.env.API_URL = "https://api.example.com";
  const payload = JSON.stringify({ nome: "Ana" });

  globalThis.fetch = async (input, options) => {
    assert.equal(String(input), "https://api.example.com/api/v1/usuarios?origem=cadastro");
    const headers = new Headers(options?.headers);
    assert.equal(headers.get("authorization"), "Bearer token-teste");
    assert.equal(headers.get("content-type"), "application/json");
    assert.equal(headers.has("origin"), false);
    assert.equal(headers.has("cookie"), false);
    assert.equal(new TextDecoder().decode(options?.body as ArrayBuffer), payload);
    assert.equal(options?.method, "POST");
    assert.equal(options?.cache, "no-store");
    assert.equal(options?.redirect, "manual");
    return Response.json({ id: "123" }, { status: 201 });
  };

  const response = await proxyApiRequest(
    new Request("https://web.example.com/api/v1/usuarios?origem=cadastro", {
      method: "POST",
      headers: {
        Authorization: "Bearer token-teste",
        "Content-Type": "application/json",
        Origin: "https://web.example.com",
        Cookie: "sessao=privada",
      },
      body: payload,
    }),
    ["usuarios"],
  );

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { id: "123" });
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("preserva erro de autenticação e resposta sem corpo", async () => {
  globalThis.fetch = async () => Response.json({ detail: "Token inválido" }, { status: 401 });
  const denied = await proxyApiRequest(new Request("https://web.example.com/api/v1/usuarios/me"), [
    "usuarios",
    "me",
  ]);
  assert.equal(denied.status, 401);
  assert.equal((await denied.json()).detail, "Token inválido");

  globalThis.fetch = async () => new Response(null, { status: 204 });
  const deleted = await proxyApiRequest(
    new Request("https://web.example.com/api/v1/usuarios/me", { method: "DELETE" }),
    ["usuarios", "me"],
  );
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), "");
});

test("rejeita caminho que possa escapar do prefixo da API", async () => {
  globalThis.fetch = async () => {
    throw new Error("Não deveria enviar requisição");
  };
  const response = await proxyApiRequest(new Request("https://web.example.com/api/v1/usuarios"), [
    "..",
    "actuator",
  ]);
  assert.equal(response.status, 400);
});

test("informa indisponibilidade sem expor detalhes internos", async () => {
  globalThis.fetch = async () => {
    throw new Error("Credencial e endereço internos");
  };
  const response = await proxyApiRequest(new Request("https://web.example.com/api/v1/usuarios"), [
    "usuarios",
  ]);
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { detail: "Não foi possível conectar à API." });
});

test("preserva upload multipart e conteúdo binário de imagem", async () => {
  const bytes = new Uint8Array([137, 80, 78, 71]);
  const form = new FormData();
  form.append("arquivo", new Blob([bytes], { type: "image/png" }), "perfil.png");
  globalThis.fetch = async (_input, options) => {
    const headers = new Headers(options?.headers);
    assert.match(headers.get("content-type") ?? "", /^multipart\/form-data; boundary=/);
    const body = new TextDecoder().decode(options?.body as ArrayBuffer);
    assert.match(body, /name="arquivo"; filename="perfil.png"/);
    return new Response(bytes, { headers: { "Content-Type": "image/png" } });
  };
  const response = await proxyApiRequest(
    new Request("https://web.example.com/api/v1/usuarios/me/foto", {
      method: "PUT",
      body: form,
    }),
    ["usuarios", "me", "foto"],
  );
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
});

test("consultas públicas de avaliações preservam autenticação nas rotas pessoais e de escrita", () => {
  assert.equal(isPublicApiRequest("GET", "/avaliacoes/resumos"), true);
  assert.equal(isPublicApiRequest("GET", "/prestadores/oficina/avaliacoes"), true);
  assert.equal(isPublicApiRequest("GET", "/prestadores/oficina/avaliacoes/resumo"), true);
  for (const path of [
    "/avaliacoes/me",
    "/avaliacoes/agendamento/123",
    "/prestadores/me/avaliacoes",
    "/prestadores/me/avaliacoes/resumo",
  ]) {
    assert.equal(isPublicApiRequest("GET", path), false);
  }
  assert.equal(isPublicApiRequest("POST", "/avaliacoes"), false);
  assert.equal(isPublicApiRequest("PUT", "/avaliacoes/123"), false);
  assert.equal(isPublicApiRequest("DELETE", "/avaliacoes/123"), false);
});

test("preserva o prazo de reenvio do código definido pela API", async () => {
  globalThis.fetch = async () =>
    Response.json(
      { detail: "Aguarde para reenviar", aguardarSegundos: 60 },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  const result = await proxyApiRequest(
    new Request("https://web.example.com/api/v1/autenticacao/email/codigo", { method: "POST" }),
    ["autenticacao", "email", "codigo"],
  );
  assert.equal(result.status, 429);
  assert.equal(result.headers.get("Retry-After"), "60");
  assert.equal(result.headers.get("cache-control"), "no-store");
});
