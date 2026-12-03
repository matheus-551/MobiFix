export function inicioMes(data: string): string {
    return `${data.slice(0, 7)}-01`;
}

export function fimMes(inicio: string): string {
    const data = new Date(`${inicio}T12:00:00Z`);

    data.setUTCMonth(data.getUTCMonth() + 1, 0);

    return data.toISOString().slice(0, 10);
}

export function mudarMes(inicio: string, quantidade: number): string {
    const data = new Date(`${inicio}T12:00:00Z`);

    data.setUTCMonth(data.getUTCMonth() + quantidade, 1);

    return data.toISOString().slice(0, 10);
}

export function celulasMes(inicio: string): (string | null)[] {
    const primeiroDia = new Date(`${inicio}T12:00:00Z`).getUTCDay();

    const quantidadeDias = Number(fimMes(inicio).slice(-2));

    const vazios: null[] = Array(primeiroDia).fill(null);

    const dias = Array.from(
        { length: quantidadeDias },
        (_, indice) => `${inicio.slice(0, 7)}-${String(indice + 1).padStart(2, '0')}`,
    );

    return [...vazios, ...dias];
}

export function nomeMes(inicio: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(`${inicio}T12:00:00Z`));
}
