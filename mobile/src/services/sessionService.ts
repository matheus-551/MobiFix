import { signOut } from 'firebase/auth';

import { auth } from '../config/firebase';
import { prepararSaida } from './encerramentoSessao';

export const MENSAGEM_SESSAO_EXPIRADA = 'Sua autenticação não é mais válida. Entre novamente.';

const ouvintes = new Set<() => void>();

export function observarExpiracao(ouvinte: () => void) {
    ouvintes.add(ouvinte);

    return () => {
        ouvintes.delete(ouvinte);
    };
}

export async function encerrarSessao(uid: string) {
    if (auth.currentUser?.uid !== uid) return;
    ouvintes.forEach((ouvinte) => ouvinte());
    await prepararSaida();

    if (auth.currentUser?.uid === uid) await signOut(auth);
}
