import { getApiOrigin } from "./serverConfig";

export async function proxyApiRequest(request: Request, path: string[]): Promise<Response> {
  if (path.some((segment) => !segment || segment === "." || segment === ".." || /[/\\]/.test(segment))) {
    return Response.json({ detail: "Caminho inválido." }, { status: 400 });
  }

  const target = new URL(`/api/v1/${path.map(encodeURIComponent).join("/")}`, getApiOrigin());
  target.search = new URL(request.url).search;

  const headers = new Headers();
  for (const name of ["authorization", "content-type", "accept"]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20_000),
    });

    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "location", "www-authenticate", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return Response.json(
      { detail: timedOut ? "A API demorou para responder." : "Não foi possível conectar à API." },
      { status: timedOut ? 504 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
