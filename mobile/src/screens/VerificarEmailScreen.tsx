import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { ErroApi } from '../services/api';
import {
    confirmarCodigo,
    mensagemErro,
    reenviarVerificacao,
    situacaoVerificacao,
    type SituacaoVerificacao,
} from '../services/authService';
import Botao from '../components/Botao';
import BotaoSair from '../components/BotaoSair';
import Campo from '../components/Campo';
import Tela from '../components/Tela';
import { colors } from '../theme/colors';

export default function VerificarEmailScreen({
    email,
    onVerificado,
}: {
    email: string;
    onVerificado: () => void | Promise<void>;
}) {
    const [codigo, setCodigo] = useState('');

    const [situacao, setSituacao] = useState<SituacaoVerificacao | null>(null);

    const [aviso, setAviso] = useState('');

    const [erro, setErro] = useState('');

    const [ocupado, setOcupado] = useState(false);

    const [agora, setAgora] = useState(() => Date.now());

    const [liberarEm, setLiberarEm] = useState(0);

    const espera = Math.max(
        0,
        Math.ceil((Math.max(liberarEm, Date.parse(situacao?.reenviarEm ?? '') || 0) - agora) / 1000),
    );

    useEffect(() => {
        let ativo = true;

        void situacaoVerificacao()
            .then((valor) => {
                if (ativo) {
                    setSituacao(valor);

                    if (valor.verificado)
                        void Promise.resolve(onVerificado()).catch((falha) => {
                            if (ativo) setErro(mensagemErro(falha));
                        });
                }
            })
            .catch((falha) => {
                if (ativo) setErro(mensagemErro(falha));
            });

        const timer = setInterval(() => setAgora(Date.now()), 1000);

        return () => {
            ativo = false;
            clearInterval(timer);
        };
    }, [email, onVerificado]);

    async function executar(confirmar: boolean) {
        if (ocupado) return;
        setOcupado(true);
        setErro('');
        setAviso('');

        try {
            if (confirmar) {
                await confirmarCodigo(codigo);
                await onVerificado();
            } else {
                const resposta = await reenviarVerificacao();

                setSituacao(resposta);
                setCodigo('');
                setAviso('Código enviado. Confira também a caixa de spam.');

                if (resposta.verificado) await onVerificado();
            }
        } catch (falha) {
            if (falha instanceof ErroApi && falha.aguardarSegundos)
                setLiberarEm(Date.now() + falha.aguardarSegundos * 1000);
            setErro(mensagemErro(falha));
        } finally {
            setOcupado(false);
            setAgora(Date.now());
        }
    }

    return (
        <Tela centralizar>
            <Text style={{ fontSize: 24, fontWeight: '700', color: colors.ink }}>Verifique seu e-mail</Text>

            <Text style={{ color: colors.muted, marginVertical: 18 }}>
                Digite o código de seis dígitos enviado para {email}. Ele vale por 10 minutos.
            </Text>

            <Campo
                placeholder="Código de verificação"
                accessibilityLabel="Código de verificação"
                value={codigo}
                onChangeText={(valor) => setCodigo(valor.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                maxLength={6}
                editable={!ocupado}
            />

            {erro ? (
                <Text accessibilityRole="alert" style={{ color: colors.error }}>
                    {erro}
                </Text>
            ) : null}

            {aviso ? (
                <Text accessibilityLiveRegion="polite" style={{ color: colors.success }}>
                    {aviso}
                </Text>
            ) : null}

            <Botao
                titulo="Confirmar e-mail"
                onPress={() => {
                    void executar(true);
                }}
                carregando={ocupado}
                desabilitado={codigo.length !== 6}
            />

            <Botao
                titulo={espera ? `Reenviar código (${espera}s)` : 'Enviar código'}
                variante="contorno"
                onPress={() => {
                    void executar(false);
                }}
                desabilitado={ocupado || espera > 0}
            />

            <BotaoSair titulo="Sair / usar outra conta" desabilitado={ocupado} />
        </Tela>
    );
}
