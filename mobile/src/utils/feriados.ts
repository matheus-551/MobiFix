import { somarDias } from './datas';

const FERIADOS_FIXOS = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']);

function sextaFeiraSanta(ano: number): string {
    const a = ano % 19;

    const b = Math.floor(ano / 100);

    const c = ano % 100;

    const d = Math.floor(b / 4);

    const e = b % 4;

    const f = Math.floor((b + 8) / 25);

    const g = Math.floor((b - f + 1) / 3);

    const h = (19 * a + b - d - g + 15) % 30;

    const i = Math.floor(c / 4);

    const k = c % 4;

    const l = (32 + 2 * e + 2 * i - h - k) % 7;

    const m = Math.floor((a + 11 * h + 22 * l) / 451);

    const mes = Math.floor((h + l - 7 * m + 114) / 31);

    const dia = ((h + l - 7 * m + 114) % 31) + 1;

    const pascoa = `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

    return somarDias(pascoa, -2);
}

export function feriadoNacional(data: string): boolean {
    const ano = Number(data.slice(0, 4));

    const mesDia = data.slice(5);

    return FERIADOS_FIXOS.has(mesDia) || data === sextaFeiraSanta(ano);
}
