import { signOut } from "firebase/auth";
import { getFirebaseAuth } from "./client";
export const SESSION_EXPIRED_MESSAGE =
    "Sua autenticação não é mais válida. Entre novamente para continuar.";

export const SESSION_EXPIRED_FLAG = "mobifix:session-expired";

export async function expireSession(expectedUid: string): Promise<void> {
    const auth = getFirebaseAuth();

    if (auth.currentUser?.uid !== expectedUid) return;

    try {
        sessionStorage.setItem(SESSION_EXPIRED_FLAG, "1");
    } catch {
        // O logout também funciona quando o armazenamento está bloqueado.
    }

    await signOut(auth);
}
