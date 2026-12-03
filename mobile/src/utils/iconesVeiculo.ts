export function iconeVeiculo(nome: string): 'motorbike' | 'truck' | 'bus' | 'car' {
    const tipo = nome
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    if (tipo.includes('moto')) return 'motorbike';

    if (tipo.includes('caminh')) return 'truck';

    if (tipo.includes('onibus')) return 'bus';

    return 'car';
}
