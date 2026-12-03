import { auth } from '../config/firebase';
import { encerrarSessao, SessaoExpiradaError, validarSessao } from './sessionService';

type ErroCampo = { field: string; message: string };

type Problema = {
    detail?: string;
    code?: string;
    aguardarSegundos?: number;
    errors?: ErroCampo[];
};

export class ErroApi extends Error {
    constructor(
        public readonly status: number,
        mensagem: string,
        public readonly aguardarSegundos = 0,
    ) {
        super(mensagem);
        this.name = 'ErroApi';
    }
}

export type Opcoes = {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    publica?: boolean;
    uidEsperado?: string;
    resposta?: 'json' | 'blob';
    transporte?: typeof fetch;
};

export function enderecoApi(caminho: string): string {
    const base = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '');

    if (!base) throw new ErroApi(0, 'Configure o endereço da API para conectar o aplicativo.');

    if (!/^https?:\/\//.test(base))
        throw new ErroApi(0, 'O endereço da API deve começar com http:// ou https://.');

    if (!caminho.startsWith('/') || caminho.startsWith('//'))
        throw new ErroApi(0, 'Caminho da API inválido.');

    return `${base}${caminho}`;
}

export async function api<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
    const endereco = enderecoApi(caminho);

    const usuario = opcoes.publica ? null : auth.currentUser;

    if (!opcoes.publica && !usuario) throw new ErroApi(401, 'Sua sessão expirou. Entre novamente.');

    if (opcoes.uidEsperado && usuario?.uid !== opcoes.uidEsperado)
        throw new ErroApi(401, 'A conta conectada mudou. Tente novamente.');

    const controller = new AbortController();

    let timeout: ReturnType<typeof setTimeout>;

    const limite = new Promise<never>((_, reject) => {
        timeout = setTimeout(() => {
            controller.abort();
            reject(new Error('timeout'));
        }, 30_000);
    });

    const aguardar = <R>(tarefa: Promise<R>) => Promise.race([tarefa, limite]);

    const multipart = typeof FormData !== 'undefined' && opcoes.body instanceof FormData;

    try {
        if (usuario) await aguardar(validarSessao(usuario));

        for (let tentativa = 0; tentativa < 2; tentativa++) {
            const token = usuario ? await aguardar(usuario.getIdToken(tentativa === 1)) : null;

            if (usuario && auth.currentUser?.uid !== usuario.uid)
                throw new ErroApi(401, 'A conta conectada mudou. Tente novamente.');

            const response = await aguardar(
                (opcoes.transporte ?? fetch)(endereco, {
                    method: opcoes.method ?? 'GET',
                    signal: controller.signal,
                    headers: {
                        Accept: opcoes.resposta === 'blob' ? 'image/jpeg,image/png' : 'application/json',
                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        ...(opcoes.body !== undefined && !multipart
                            ? { 'Content-Type': 'application/json' }
                            : {}),
                    },
                    ...(opcoes.body !== undefined
                        ? {
                              body: multipart ? (opcoes.body as FormData) : JSON.stringify(opcoes.body),
                          }
                        : {}),
                    cache: 'no-store',
                }),
            );

            if (usuario && auth.currentUser?.uid !== usuario.uid)
                throw new ErroApi(401, 'A conta conectada mudou. Tente novamente.');

            if (!response.ok) {
                const problema: Problema = await aguardar(response.json().catch(() => ({})));

                if (
                    response.status === 401 &&
                    usuario &&
                    tentativa === 0 &&
                    problema.code !== 'SESSION_EXPIRED'
                )
                    continue;

                if (response.status === 401 && usuario) await encerrarSessao(usuario.uid);

                const mensagem =
                    response.status === 401
                        ? 'Sua sessão não foi aceita. Entre novamente.'
                        : problema.errors?.map((erro) => `${erro.field}: ${erro.message}`).join('\n') ||
                          problema.detail ||
                          (response.status === 503
                              ? 'O serviço está indisponível. Tente novamente mais tarde.'
                              : 'Não foi possível concluir a solicitação.');

                const espera = Number(problema.aguardarSegundos ?? response.headers?.get('Retry-After') ?? 0);

                throw new ErroApi(response.status, mensagem, Number.isFinite(espera) ? espera : 0);
            }

            if (response.status === 204) return undefined as T;

            const dados =
                opcoes.resposta === 'blob'
                    ? await aguardar(response.blob())
                    : await aguardar(response.json());

            if (usuario && auth.currentUser?.uid !== usuario.uid) {
                throw new ErroApi(401, 'A conta conectada mudou. Tente novamente.');
            }

            return dados as T;
        }

        throw new ErroApi(401, 'Sua sessão expirou. Entre novamente.');
    } catch (erro) {
        if (erro instanceof ErroApi) throw erro;

        if (erro instanceof SessaoExpiradaError) throw new ErroApi(401, erro.message);
        throw new ErroApi(
            0,
            controller.signal.aborted
                ? 'A API demorou para responder. Tente novamente.'
                : 'Não foi possível conectar à API. Confira sua conexão e tente novamente.',
        );
    } finally {
        clearTimeout(timeout!);
    }
}
