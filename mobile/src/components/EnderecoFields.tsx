import { useEffect, useRef, useState } from 'react';
import { Text } from 'react-native';

import type { Endereco } from '../services/contratos';
import { consultarCep } from '../services/enderecoService';
import { mensagemErro } from '../services/authService';
import { UFS } from '../constants/catalogo';
import Campo from './Campo';
import SelectCampo from './SelectCampo';
import { colors } from '../theme/colors';

export default function EnderecoFields({
    valor,
    alterar,
}: {
    valor: Endereco;
    alterar: (patch: Partial<Endereco>) => void;
}) {
    const [aviso, setAviso] = useState('');

    const cepAnterior = useRef(valor.cep);

    const ref = useRef(alterar);

    useEffect(() => {
        ref.current = alterar;
    });
    useEffect(() => {
        if (cepAnterior.current === valor.cep) return;
        cepAnterior.current = valor.cep;

        const cep = valor.cep.replace(/\D/g, '');

        if (cep.length !== 8) return;

        const controller = new AbortController();

        let ativo = true;

        const timer = setTimeout(() => {
            setAviso('Consultando CEP...');

            const limite = setTimeout(() => controller.abort(), 8000);

            void consultarCep(cep, controller.signal)
                .then((patch) => {
                    if (ativo) {
                        ref.current(Object.fromEntries(Object.entries(patch).filter(([, campo]) => campo)));
                        setAviso('Endereço preenchido. Confira e informe o número.');
                    }
                })
                .catch((erro) => {
                    if (ativo) setAviso(mensagemErro(erro));
                })
                .finally(() => clearTimeout(limite));
        }, 450);

        return () => {
            ativo = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [valor.cep]);

    return (
        <>
            <Campo
                placeholder="CEP"
                accessibilityLabel="CEP"
                keyboardType="number-pad"
                value={valor.cep}
                maxLength={9}
                onChangeText={(cep) => alterar({ cep: cep.replace(/\D/g, '').slice(0, 8) })}
            />

            {aviso ? (
                <Text accessibilityLiveRegion="polite" style={{ color: colors.muted, marginBottom: 12 }}>
                    {aviso}
                </Text>
            ) : null}

            {(['logradouro', 'numero', 'complemento', 'bairro', 'cidade'] as const).map((campo) => (
                <Campo
                    key={campo}
                    placeholder={
                        {
                            logradouro: 'Logradouro',
                            numero: 'Número',
                            complemento: 'Complemento (opcional)',
                            bairro: 'Bairro',
                            cidade: 'Cidade',
                        }[campo]
                    }
                    value={valor[campo] ?? ''}
                    onChangeText={(texto) => alterar({ [campo]: texto })}
                    maxLength={campo === 'numero' ? 20 : campo === 'logradouro' ? 200 : 100}
                />
            ))}

            <SelectCampo
                placeholder="UF do endereço"
                valor={valor.uf}
                opcoes={UFS}
                onChange={(uf) => alterar({ uf })}
            />
        </>
    );
}
