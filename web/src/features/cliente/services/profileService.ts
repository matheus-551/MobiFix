import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { apiRequest } from "@/shared/lib/api/http";
import { ApiError } from "@/shared/lib/api/ApiError";
import { getFirebaseAuth } from "@/shared/lib/firebase/client";
import type { ClientProfile } from "@/shared/types/domain";
import { getErrorCode } from "@/shared/utils/firebaseErrors";
import { onlyDigits } from "@/shared/utils/format";
import { withTimeout } from "@/shared/utils/timeout";
import type { ApiUser } from "../types";
import { ensureApiUser } from "./vehicleService";

export interface ClientProfileInput {
  uid: string;
  email: string | null;

  currentProfile: ClientProfile | null;
  firstName: string;
  lastName: string;
  phone: string;
  state: string;
}

export async function updateClientProfile(input: ClientProfileInput): Promise<void> {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();

  await ensureApiUser(input.currentProfile, input.email);
  await apiRequest<ApiUser>("/usuarios/me", {
    method: "PUT",
    body: { nome: firstName, sobrenome: lastName, telefone: onlyDigits(input.phone), uf: input.state },
  });
}

export class WrongCurrentPasswordError extends Error {
  constructor() {
    super("A senha atual está incorreta.");
    this.name = "WrongCurrentPasswordError";
  }
}

const PASSWORD_TIMEOUT_MS = 20_000;
const PASSWORD_TIMEOUT_MESSAGE = "O servidor de autenticação demorou demais para responder. Tente novamente.";

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const user = getFirebaseAuth().currentUser;
  if (!user || !user.email) throw new ApiError(401, "Sua sessão expirou. Entre novamente para continuar.");

  try {
    await withTimeout(
      reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword)),
      PASSWORD_TIMEOUT_MS,
      PASSWORD_TIMEOUT_MESSAGE,
    );
  } catch (error) {
    const code = getErrorCode(error);
    if (code === "auth/wrong-password" || code === "auth/invalid-credential") throw new WrongCurrentPasswordError();
    throw error;
  }
  await withTimeout(updatePassword(user, newPassword), PASSWORD_TIMEOUT_MS, PASSWORD_TIMEOUT_MESSAGE);
}
