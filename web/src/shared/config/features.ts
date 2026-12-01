import { parseBooleanFlag } from "../utils/flags";

export const EMAIL_VERIFICATION_ENABLED = parseBooleanFlag(
  process.env.NEXT_PUBLIC_EMAIL_VERIFICATION_ENABLED,
  true,
);

export function isEmailAccessGranted(emailVerified: boolean): boolean {
  return !EMAIL_VERIFICATION_ENABLED || emailVerified;
}
