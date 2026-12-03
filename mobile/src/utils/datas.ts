export function hoje(): string {
    const partes = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Sao_Paulo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date());

    const parte = (tipo: string) => partes.find((item) => item.type === tipo)?.value;

    return `${parte('year')}-${parte('month')}-${parte('day')}`;
}

export function somarDias(data: string, quantidade: number): string {
    const dia = new Date(`${data}T12:00:00Z`);

    dia.setUTCDate(dia.getUTCDate() + quantidade);

    return dia.toISOString().slice(0, 10);
}

export const dataBr = (data: string) => data.split('-').reverse().join('/');

export const hora = (valor: string) => valor.slice(0, 5);

export const futuro = (data: string, horario: string) =>
    Date.parse(`${data}T${horario.length === 5 ? horario + ':00' : horario}-03:00`) > Date.now();

export function dataValida(data: string): boolean {
    return (
        /^\d{4}-\d{2}-\d{2}$/.test(data) &&
        !Number.isNaN(Date.parse(data)) &&
        new Date(`${data}T12:00:00Z`).toISOString().slice(0, 10) === data
    );
}
