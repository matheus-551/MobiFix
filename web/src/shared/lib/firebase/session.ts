import { signOut, type User } from "firebase/auth";
import { getFirebaseAuth } from "./client";
import { isSessionExpired, sessionExpiresAt, SESSION_EXPIRED_MESSAGE } from "@/shared/utils/sessionPolicy";

export const SESSION_EXPIRED_FLAG = "mobifix:session-expired";

export class SessionExpiredError extends Error {
  constructor() {
    super(SESSION_EXPIRED_MESSAGE);
    this.name = "SessionExpiredError";
  }
}

export async function expireSession(expectedUid: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (auth.currentUser?.uid !== expectedUid) return;
  try {
    sessionStorage.setItem(SESSION_EXPIRED_FLAG, "1");
  } catch {
    // O encerramento também funciona quando o navegador bloqueia o armazenamento.
  }
  await signOut(auth);
}

export async function checkSession(user: User): Promise<number> {
  const result = await user.getIdTokenResult();
  if (isSessionExpired(result.authTime)) {
    await expireSession(user.uid);
    throw new SessionExpiredError();
  }
  return sessionExpiresAt(result.authTime);
}
