import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useAuth } from '../context/AuthContext';

export function useConsulta<T>(consulta: () => Promise<T>, chave: string, habilitada = true) {
    const { usuario } = useAuth();

    const [estado, setEstado] = useState<{
        chave: string;
        dados: T | null;
        erro: unknown;
    } | null>(null);

    const [versao, setVersao] = useState(0);

    const ref = useRef(consulta);

    const completa = `${usuario?.uid ?? 'publico'}:${chave}:${versao}`;

    useEffect(() => {
        ref.current = consulta;
    });
    useFocusEffect(
        useCallback(() => {
            setVersao((valor) => valor + 1);
        }, []),
    );
    useEffect(() => {
        if (!habilitada) return;

        let ativo = true;

        void ref.current().then(
            (dados) => {
                if (ativo) setEstado({ chave: completa, dados, erro: null });
            },
            (erro) => {
                if (ativo) setEstado({ chave: completa, dados: null, erro });
            },
        );

        return () => {
            ativo = false;
        };
    }, [completa, habilitada]);

    const pronta = estado?.chave === completa;

    return {
        dados: pronta ? estado.dados : null,
        erro: pronta ? estado.erro : null,
        carregando: habilitada && !pronta,
        recarregar: () => setVersao((valor) => valor + 1),
    };
}
