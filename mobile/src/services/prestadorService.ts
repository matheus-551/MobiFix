import { api, ErroApi } from './api';
import { Pagina, PrestadorApi, PerfilProfissionalApi, CriarPerfilProfissional } from './contratos';

export type Prestador = {
    id: string;
    nomeExibicao: string;
    cidade: string;
    uf: string;
    tiposVeiculo: string[];
    especialidades: string[];
};

export async function buscarPrestadores(filtros: {
    page: number;
    tipoVeiculoId?: number;
    especialidadeId?: number;
    cidade?: string;
    uf?: string;
}): Promise<Pagina<Prestador>> {
    const params = Object.entries({ size: 20, ...filtros })
        .filter(([, valor]) => valor !== undefined)
        .map(([chave, valor]) => `${encodeURIComponent(chave)}=${encodeURIComponent(String(valor))}`)
        .join('&');

    const pagina = await api<Pagina<PrestadorApi>>(`/prestadores?${params}`, {
        publica: true,
    });

    return {
        ...pagina,
        content: pagina.content.map((item) => ({
            id: item.id,
            nomeExibicao: item.nome,
            cidade: item.cidade,
            uf: item.uf,
            tiposVeiculo: item.tiposVeiculo.map((tipo) => tipo.nome),
            especialidades: item.especialidades.map((esp) => esp.nome),
        })),
    };
}

export const consultarPrestador = (id: string) =>
    api<PrestadorApi>(`/prestadores/${encodeURIComponent(id)}`, {
        publica: true,
    });

export const meuPerfilProfissional = () => api<PerfilProfissionalApi>('/prestadores/me/perfil');

export const editarPerfilProfissional = (body: CriarPerfilProfissional) =>
    api<PerfilProfissionalApi>('/prestadores/me/perfil', { method: 'PUT', body });

export async function consultarPrestadorOpcional(id: string): Promise<PrestadorApi | null> {
    try {
        return await consultarPrestador(id);
    } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 404) return null;
        throw erro;
    }
}
