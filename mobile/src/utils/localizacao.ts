const ESTADOS: Record<string, string> = {
    acre: 'AC',
    alagoas: 'AL',
    amapa: 'AP',
    amazonas: 'AM',
    bahia: 'BA',
    ceara: 'CE',
    'distrito federal': 'DF',
    'espirito santo': 'ES',
    goias: 'GO',
    maranhao: 'MA',
    'mato grosso': 'MT',
    'mato grosso do sul': 'MS',
    'minas gerais': 'MG',
    para: 'PA',
    paraiba: 'PB',
    parana: 'PR',
    pernambuco: 'PE',
    piaui: 'PI',
    'rio de janeiro': 'RJ',
    'rio grande do norte': 'RN',
    'rio grande do sul': 'RS',
    rondonia: 'RO',
    roraima: 'RR',
    'santa catarina': 'SC',
    'sao paulo': 'SP',
    sergipe: 'SE',
    tocantins: 'TO',
};

type EnderecoLocalizado = {
    city?: string | null;
    subregion?: string | null;
    region?: string | null;
    isoCountryCode?: string | null;
};

export function cidadeUf(endereco: EnderecoLocalizado): { cidade: string; uf: string } | null {
    if (endereco.isoCountryCode && endereco.isoCountryCode.toUpperCase() !== 'BR') return null;

    const regiao = endereco.region?.trim() ?? '';

    const normalizada = regiao
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

    const uf =
        ESTADOS[normalizada] ??
        (Object.values(ESTADOS).includes(regiao.toUpperCase()) ? regiao.toUpperCase() : '');

    const cidade = (endereco.city || endereco.subregion)?.trim();

    return cidade && uf ? { cidade, uf } : null;
}
