import { api, ErroApi } from './api';
import type { Endereco } from './contratos';

export const ENDERECO_VAZIO: Endereco = {
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    uf: '',
};

export const temEndereco = (valor: Endereco) =>
    [valor.cep, valor.logradouro, valor.numero, valor.bairro, valor.cidade].some((campo) => campo.trim());

export function validarEndereco(valor: Endereco): string | null {
    if (
        !/^\d{8}$/.test(valor.cep.replace(/\D/g, '')) ||
        !valor.logradouro.trim() ||
        !valor.numero.trim() ||
        !valor.bairro.trim() ||
        !valor.cidade.trim() ||
        !/^[A-Z]{2}$/.test(valor.uf)
    )
        return 'Preencha CEP, logradouro, número, bairro, cidade e UF.';

    return null;
}

export async function consultarCep(cep: string, signal: AbortSignal): Promise<Partial<Endereco>> {
    const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal,
    });

    if (!response.ok)
        throw new ErroApi(0, 'Não foi possível consultar o CEP. Preencha o endereço manualmente.');

    const resultado = await response.json();

    if (resultado.erro) throw new ErroApi(404, 'CEP não encontrado. Preencha o endereço manualmente.');

    return {
        logradouro: resultado.logradouro ?? '',
        bairro: resultado.bairro ?? '',
        cidade: resultado.localidade ?? '',
        uf: resultado.uf ?? '',
    };
}

export async function meuEndereco(): Promise<Endereco> {
    try {
        return await api<Endereco>('/usuarios/me/endereco');
    } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 404) return { ...ENDERECO_VAZIO };
        throw erro;
    }
}

export function salvarEndereco(valor: Endereco) {
    const erro = temEndereco(valor) ? validarEndereco(valor) : null;

    if (erro) return Promise.reject(new ErroApi(400, erro));

    return api<void>(
        '/usuarios/me/endereco',
        temEndereco(valor)
            ? { method: 'PUT', body: { ...valor, cep: valor.cep.replace(/\D/g, '') } }
            : { method: 'DELETE' },
    );
}
