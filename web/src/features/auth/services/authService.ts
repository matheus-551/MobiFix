import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/shared/lib/firebase/client";
import { EMAIL_VERIFICATION_ENABLED } from "@/shared/config/features";
import { getErrorCode } from "@/shared/utils/firebaseErrors";
import { withTimeout } from "@/shared/utils/timeout";
import { routes } from "@/routes";
import { checkResend, describeBlock, markSent } from "../utils/resendPolicy";
import { isContinueUrlError } from "../utils/continueUrlError";
import { saveMyAddress, hasAddress, type AddressValues } from "@/shared/services/addressService";
import { syncApiUserAfterSignup } from "./apiAccountService";

export interface ClientRegistrationInput {
  address?: AddressValues;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  state: string;
  password: string;
}

export interface RegistrationResult {
  verificationRequired: boolean;

  verificationEmail?: Promise<boolean>;
}

const AUTH_TIMEOUT_MS = 20_000;
const AUTH_TIMEOUT_MESSAGE =
  "O servidor de autenticação demorou demais para responder. Verifique sua conexão e tente novamente.";

export class ResendBlockedError extends Error {
  constructor(
    message: string,
    public readonly waitSeconds: number,
  ) {
    super(message);
    this.name = "ResendBlockedError";
  }
}

function actionSettings() {
  return { url: `${window.location.origin}${routes.login}` };
}

export const verificationKey = (uid: string) => `verify:${uid}`;
const resetKey = (email: string) => `reset:${email.trim().toLowerCase()}`;

export async function signIn(
  email: string,
  password: string,
  remember: boolean,
): Promise<{ emailVerified: boolean }> {
  const auth = getFirebaseAuth();
  return withTimeout(
    (async () => {
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      return { emailVerified: credential.user.emailVerified };
    })(),
    AUTH_TIMEOUT_MS,
    AUTH_TIMEOUT_MESSAGE,
  );
}

export async function signOutUser(): Promise<void> {
  await signOut(getFirebaseAuth());
}

async function sendVerificationLink(user: User): Promise<void> {
  try {
    await sendEmailVerification(user, actionSettings());
  } catch (error) {
    if (!isContinueUrlError(getErrorCode(error))) throw error;
    await sendEmailVerification(user);
  }
}

export async function dispatchVerificationEmail(user: User): Promise<boolean> {
  try {
    await sendVerificationLink(user);
    markSent(verificationKey(user.uid));
    return true;
  } catch {
    return false;
  }
}

export async function resendVerificationEmail(): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user) throw new Error("Sessão não encontrada.");
  const decision = checkResend(verificationKey(user.uid));
  if (!decision.allowed) throw new ResendBlockedError(describeBlock(decision), decision.waitSeconds);
  await sendVerificationLink(user);
  markSent(verificationKey(user.uid));
}

export async function refreshEmailVerification(): Promise<boolean> {
  const user = getFirebaseAuth().currentUser;
  if (!user) return false;
  await user.reload();
  if (user.emailVerified) await user.getIdToken(true);
  return user.emailVerified;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const key = resetKey(email);
  const decision = checkResend(key);
  if (!decision.allowed) throw new ResendBlockedError(describeBlock(decision), decision.waitSeconds);
  const auth = getFirebaseAuth();
  try {
    try {
      await sendPasswordResetEmail(auth, email.trim(), actionSettings());
    } catch (error) {
      if (!isContinueUrlError(getErrorCode(error))) throw error;
      await sendPasswordResetEmail(auth, email.trim());
    }
  } catch (error) {
    if (getErrorCode(error) !== "auth/user-not-found") throw error;
  }
  markSent(key);
}

export async function createAccount(email: string, password: string, displayName: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (auth.currentUser?.email?.toLowerCase() === email.toLowerCase()) {
    await reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(email, password));
    return auth.currentUser;
  }
  const { user } = await withTimeout(
    (async () => {
      await setPersistence(auth, browserLocalPersistence);
      return createUserWithEmailAndPassword(auth, email, password);
    })(),
    AUTH_TIMEOUT_MS,
    AUTH_TIMEOUT_MESSAGE,
  );

  void updateProfile(user, { displayName }).catch(() => undefined);
  return user;
}

export async function registerClient(input: ClientRegistrationInput): Promise<RegistrationResult> {
  const email = input.email.trim().toLowerCase();
  const nome = input.firstName.trim();
  const sobrenome = input.lastName.trim();
  const user = await createAccount(email, input.password, `${nome} ${sobrenome}`);

  await syncApiUserAfterSignup("CLIENTE", {
    nome,
    sobrenome,
    email,
    telefone: input.phone,
    uf: input.state,
  });
  if (input.address && hasAddress(input.address)) await saveMyAddress(input.address);
  return startVerification(user);
}

export function startVerification(user: User): RegistrationResult {
  if (!EMAIL_VERIFICATION_ENABLED) return { verificationRequired: false };
  return { verificationRequired: true, verificationEmail: dispatchVerificationEmail(user) };
}
