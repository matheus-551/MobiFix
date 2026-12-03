import { api } from './api';
import type { DadosVeiculo, VeiculoApi } from './contratos';

export const meusVeiculos = () => api<VeiculoApi[]>('/veiculos/me');

export const criarVeiculo = (body: DadosVeiculo) => api<VeiculoApi>('/veiculos', { method: 'POST', body });

export const editarVeiculo = (id: string, body: DadosVeiculo) =>
    api<VeiculoApi>(`/veiculos/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body,
    });

export const excluirVeiculo = (id: string) =>
    api<void>(`/veiculos/${encodeURIComponent(id)}`, { method: 'DELETE' });
