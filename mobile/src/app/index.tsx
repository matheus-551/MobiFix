import { Redirect } from 'expo-router';

import { useAuth } from '../context/AuthContext';

export default function Index() {
    const { usuario, verificado, sessao } = useAuth();

    if (!usuario) return <Redirect href="/login" />;

    if (!verificado) return <Redirect href="/verificar-email" />;

    if (sessao?.estado === 'cadastro') return <Redirect href="/concluir-cadastro" />;

    return (
        <Redirect
            href={
                sessao?.estado === 'pronta' && sessao.perfil.papel === 'PRESTADOR' ? '/prestador' : '/cliente'
            }
        />
    );
}
