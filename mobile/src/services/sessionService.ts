import { signOut, type User } from 'firebase/auth';

import { auth } from '../config/firebase';
import { prepararSaida } from './encerramentoSessao';
import { sessaoExpirada, vencimentoSessao } from '../utils/sessionPolicy';

export const MENSAGEM_SESSAO_EXPIRADA = 'Sua sessão expirou após cinco horas. Entre novamente.';

const ouvintes = new Set<() => void>();

export class SessaoExpiradaError extends Error {
    constructor() {
        super(MENSAGEM_SESSAO_EXPIRADA);
    }
}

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

export async function validarSessao(usuario: User): Promise<number> {
    const resultado = await usuario.getIdTokenResult();

    if (sessaoExpirada(resultado.authTime)) {
        await encerrarSessao(usuario.uid);
        throw new SessaoExpiradaError();
    }

    return vencimentoSessao(resultado.authTime);
}
