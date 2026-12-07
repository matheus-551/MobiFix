import { onAuthStateChanged, type User } from 'firebase/auth';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';

import { auth } from '../config/firebase';
import { aguardarCadastro, atualizarVerificacao, mensagemErro } from '../services/authService';
import { carregarSessao, type Sessao } from '../services/perfilService';
import { MENSAGEM_SESSAO_EXPIRADA, observarExpiracao } from '../services/sessionService';

type Estado = {
    carregando: boolean;
    usuario: User | null;
    verificado: boolean;
    sessao: Sessao | null;
    erro: string;
    aviso: string;
};

type Contexto = Estado & {
    recarregar: () => Promise<void>;
    verificarEmail: () => Promise<void>;
};

const inicial: Estado = {
    carregando: true,
    usuario: null,
    verificado: false,
    sessao: null,
    erro: '',
    aviso: '',
};

const AuthContext = createContext<Contexto | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [estado, setEstado] = useState<Estado>(inicial);

    const geracao = useRef(0);

    const aviso = useRef('');

    const carregar = useCallback(async (usuario: User | null) => {
        const requisicao = ++geracao.current;

        await aguardarCadastro();

        if (requisicao !== geracao.current || auth.currentUser?.uid !== usuario?.uid) return;

        if (!usuario) {
            setEstado({ ...inicial, carregando: false, aviso: aviso.current });

            return;
        }

        setEstado({
            ...inicial,
            usuario,
            verificado: usuario.emailVerified,
            aviso: aviso.current,
        });

        try {
            const sessao = await carregarSessao();

            if (requisicao === geracao.current && auth.currentUser?.uid === usuario.uid) {
                aviso.current = '';
                setEstado({
                    carregando: false,
                    usuario,
                    verificado: usuario.emailVerified,
                    sessao,
                    erro: '',
                    aviso: '',
                });
            }
        } catch (erro) {
            if (requisicao === geracao.current && auth.currentUser?.uid === usuario.uid) {
                setEstado({
                    ...inicial,
                    carregando: false,
                    usuario,
                    verificado: usuario.emailVerified,
                    erro: mensagemErro(erro),
                    aviso: aviso.current,
                });
            }
        }
    }, []);

    useEffect(() => {
        const pararAviso = observarExpiracao(() => {
            aviso.current = MENSAGEM_SESSAO_EXPIRADA;
        });

        const pararAuth = onAuthStateChanged(
            auth,
            (usuario) => {
                void carregar(usuario);
            },
            (erro) => {
                setEstado({ ...inicial, carregando: false, erro: mensagemErro(erro) });
            },
        );

        return () => {
            pararAuth();
            pararAviso();
        };
    }, [carregar]);

    const recarregar = useCallback(() => carregar(auth.currentUser), [carregar]);

    const verificarEmail = useCallback(async () => {
        await atualizarVerificacao();
        await recarregar();
    }, [recarregar]);

    const valor = useMemo(
        () => ({ ...estado, recarregar, verificarEmail }),
        [estado, recarregar, verificarEmail],
    );

    return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const contexto = useContext(AuthContext);

    if (!contexto) throw new Error('Contexto de autenticação não encontrado.');

    return contexto;
}
