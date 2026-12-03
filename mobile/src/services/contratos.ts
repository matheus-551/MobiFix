import { Papel } from '../types';

export type ItemCatalogo = { id: number; nome: string };

export type UsuarioApi = {
    id: string;
    nome: string;
    sobrenome: string;
    email: string;
    telefone: string;
    uf: string;
    tipo: Papel;
    ativo: boolean;
};

export type Endereco = {
    logradouro: string;
    numero: string;
    complemento: string | null;
    bairro: string;
    cidade: string;
    uf: string;
    cep: string;
};

export type PerfilProfissionalApi = {
    id: string;
    usuarioId: string;
    nomeFantasia: string | null;
    descricao: string | null;
    endereco: Endereco;
    tiposVeiculoIds: number[];
    especialidadeIds: number[];
};

export type CriarPerfilProfissional = {
    nomeFantasia: string | null;
    descricao: string | null;
    endereco: Endereco;
    tiposVeiculoIds: number[];
    especialidadeIds: number[];
};

export type PrestadorApi = {
    id: string;
    nome: string;
    descricao: string | null;
    cidade: string;
    uf: string;
    tiposVeiculo: ItemCatalogo[];
    especialidades: ItemCatalogo[];
};

export type Pagina<T> = {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
};

export type VeiculoApi = {
    id: string;
    clienteId: string;
    tipoVeiculoId: number;
    marca: string;
    modelo: string;
    ano: number;
    placa: string | null;
};

export type DadosVeiculo = Omit<VeiculoApi, 'id' | 'clienteId'>;

export type HorarioApi = {
    id: string;
    prestadorId: string;
    data: string;
    horaInicio: string;
    capacidadeTotal: number;
    bloqueado: boolean;
};

export type HorarioDisponivel = {
    id: string;
    data: string;
    horaInicio: string;
    vagasDisponiveis: number;
};

export type StatusAgendamento = 'PENDENTE' | 'CONFIRMADO' | 'CANCELADO' | 'CONCLUIDO';

export type AgendamentoApi = {
    id: string;
    clienteId: string;
    prestadorId: string;
    veiculoId: string;
    horarioId: string;
    especialidadeId: number;
    especialidadeIds: number[];
    descricaoProblema: string | null;
    clienteNome: string | null;
    veiculoTipo: string | null;
    veiculoModelo: string | null;
    data: string;
    horaInicio: string;
    status: StatusAgendamento;
    criadoEm: string;
    concluidoEm: string | null;
};

export type NotaServico = {
    especialidadeId: number;
    nome: string;
    nota: number;
};

export type AvaliacaoApi = {
    id: string;
    agendamentoId: string | null;
    prestadorId: string;
    notaGeral: number;
    comentario: string | null;
    dataAtendimento: string;
    servicos: NotaServico[];
    criadoEm: string;
};

export type ResumoAvaliacoes = {
    mediaGeral: number | null;
    quantidade: number;
    distribuicao: Record<string, number>;
    servicos: {
        especialidadeId: number;
        nome: string;
        media: number;
        quantidade: number;
    }[];
};

export type PaginaAvaliacoes = {
    content: AvaliacaoApi[];
    totalElements: number;
    number: number;
    size: number;
};
