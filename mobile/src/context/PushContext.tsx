import { router, useRootNavigationState } from 'expo-router';
import { AppState } from 'react-native';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { auth } from '../config/firebase';
import { antesDeSair } from '../services/encerramentoSessao';
import { consultarNotificacao, marcarNotificacaoLida } from '../services/notificacaoService';
import { ativarPush, configuracaoPush, desativarPush, moduloNotificacoes } from '../services/pushService';
import { destinoNotificacao, identificarPush } from '../utils/destinoNotificacao';
import { useAuth } from './AuthContext';

type Contexto = { situacao: string; ocupado: boolean; versao: number; ativar: () => Promise<void> };

const PushContext = createContext<Contexto | null>(null);

export function PushProvider({ children }: { children: ReactNode }) {
    const { usuario, sessao, verificado, carregando } = useAuth();

    const navegacao = useRootNavigationState();

    const perfil = sessao?.estado === 'pronta' ? sessao.perfil : null;

    const pronta = Boolean(usuario && perfil && verificado && !carregando);

    const [situacao, setSituacao] = useState(
        () => configuracaoPush() ?? 'Ative as notificações para receber atualizações neste aparelho.',
    );

    const [ocupado, setOcupado] = useState(false);

    const [versao, setVersao] = useState(0);

    const [pendente, setPendente] = useState<ReturnType<typeof identificarPush>>(null);

    const atual = useRef({ usuario, perfil });

    const emRegistro = useRef<string | null>(null);

    useEffect(() => {
        atual.current = { usuario, perfil };
    });

    const registrar = useCallback(
        async (solicitar: boolean) => {
            if (!usuario || !pronta || emRegistro.current === usuario.uid) return;

            emRegistro.current = usuario.uid;
            setOcupado(true);

            try {
                const mensagem = await ativarPush(usuario, solicitar);

                if (auth.currentUser?.uid === usuario.uid) setSituacao(mensagem);
            } catch {
                if (auth.currentUser?.uid === usuario.uid)
                    setSituacao(
                        'Não foi possível ativar push. Confira a conexão e a configuração do APK e tente novamente.',
                    );
            } finally {
                if (emRegistro.current === usuario.uid) {
                    emRegistro.current = null;
                    setOcupado(false);
                }
            }
        },
        [usuario, pronta],
    );

    useEffect(
        () =>
            antesDeSair(async () => {
                await desativarPush();

                const modulo = await moduloNotificacoes();

                await modulo?.dismissAllNotificationsAsync();
                modulo?.clearLastNotificationResponse();
            }),
        [],
    );

    useEffect(() => {
        let ativo = true;

        const parar: (() => void)[] = [];

        void moduloNotificacoes()
            .then((modulo) => {
                if (!modulo || !ativo) return;

                modulo.setNotificationHandler({
                    handleNotification: async (item) => {
                        const data = identificarPush(item.request.content.data);

                        const visivel =
                            !!data && atual.current.perfil?.id === data.usuarioId && !!auth.currentUser;

                        return {
                            shouldShowBanner: visivel,
                            shouldShowList: visivel,
                            shouldPlaySound: false,
                            shouldSetBadge: false,
                        };
                    },
                });

                const respostaInicial = modulo.getLastNotificationResponse();

                if (respostaInicial)
                    setPendente(identificarPush(respostaInicial.notification.request.content.data));

                const respostaListener = modulo.addNotificationResponseReceivedListener((resposta) => {
                    if (ativo) setPendente(identificarPush(resposta.notification.request.content.data));
                });

                parar.push(() => respostaListener.remove());

                const recebimentoListener = modulo.addNotificationReceivedListener((item) => {
                    const data = identificarPush(item.request.content.data);

                    if (ativo && data?.usuarioId === atual.current.perfil?.id)
                        setVersao((valor) => valor + 1);
                });

                parar.push(() => recebimentoListener.remove());
            })
            .catch(() => {
                if (ativo) setSituacao('Não foi possível iniciar o recebimento de push neste build.');
            });

        return () => {
            ativo = false;
            parar.forEach((funcao) => funcao());
        };
    }, []);

    useEffect(() => {
        if (!pronta) return;

        const inicio = setTimeout(() => {
            void registrar(false);
        }, 0);

        const renovacao = setInterval(
            () => {
                if (AppState.currentState === 'active') void registrar(false);
            },
            24 * 60 * 60 * 1000,
        );

        const observar = AppState.addEventListener('change', (estado) => {
            if (estado === 'active') void registrar(false);
        });

        let ativo = true;

        let removerToken: (() => void) | undefined;

        void moduloNotificacoes()
            .then((modulo) => {
                if (modulo && ativo) {
                    const listener = modulo.addPushTokenListener(() => {
                        void registrar(false);
                    });

                    removerToken = () => listener.remove();
                }
            })
            .catch(() => undefined);

        return () => {
            ativo = false;
            clearTimeout(inicio);
            clearInterval(renovacao);
            observar.remove();
            removerToken?.();
            void desativarPush().catch(() => undefined);
        };
    }, [pronta, registrar]);

    useEffect(() => {
        if (!pronta || !usuario || !perfil || !navegacao?.key || !pendente) return;

        let ativo = true;

        const uid = usuario.uid;

        async function abrir() {
            try {
                if (pendente!.usuarioId !== perfil!.id) return;

                const item = await consultarNotificacao(pendente!.notificacaoId, uid);

                const destino = destinoNotificacao(item, perfil!);

                if (!ativo || auth.currentUser?.uid !== uid || !destino) return;

                await marcarNotificacaoLida(item.id, uid);

                if (ativo && auth.currentUser?.uid === uid) router.push(destino);
            } catch {
                if (ativo)
                    setSituacao('Não foi possível abrir o aviso. Consulte o histórico de notificações.');
            } finally {
                const modulo = await moduloNotificacoes().catch(() => null);

                if (ativo) {
                    modulo?.clearLastNotificationResponse();
                    setPendente(null);
                }
            }
        }

        void abrir();

        return () => {
            ativo = false;
        };
    }, [pronta, usuario, perfil, navegacao?.key, pendente]);

    return (
        <PushContext.Provider value={{ situacao, ocupado, versao, ativar: () => registrar(true) }}>
            {children}
        </PushContext.Provider>
    );
}

export function usePush() {
    const contexto = useContext(PushContext);

    if (!contexto) throw new Error('Contexto de notificações não encontrado.');

    return contexto;
}
