/** Rules for the V2 sign-up and sign-in screens. */
export const PIN_LENGTH = 6;
export const OTP_LENGTH = 4;

export interface PasswordRules { length: boolean; uppercase: boolean; number: boolean }

export function passwordRules(password: string): PasswordRules {
  return { length: password.length >= 8, uppercase: /[A-Z]/.test(password), number: /\d/.test(password) };
}

export function passwordValid(password: string): boolean {
  const rules = passwordRules(password);
  return rules.length && rules.uppercase && rules.number;
}

const ALIAS_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Prototype alias: six letters and digits derived from the account identity, stable for the same email. */
export function aliasFor(identity: string): string {
  let hash = 2166136261;
  for (const char of identity.trim().toLowerCase()) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  let alias = "";
  for (let i = 0; i < 6; i++) {
    alias += ALIAS_CHARS[hash % ALIAS_CHARS.length];
    hash = (Math.imul(hash, 1103515245) + 12345) >>> 0;
  }
  return alias;
}

/** An invite code is a friend's six-character code or alias; returns the problem, or null when usable. */
export function inviteCodeError(code: string, ownAlias: string, blocked: readonly string[] = []): string | null {
  const value = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(value)) return "Enter the 6-character code or alias.";
  if (value === ownAlias.toUpperCase()) return "You can't use your own alias.";
  if (blocked.includes(value)) return "This code can't be used. Check it with your friend.";
  return null;
}

/** jasmine@gmail.com → j••••e@gmail.com */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  if (at < 1) return email;
  const local = email.slice(0, at);
  if (local.length <= 2) return `${local[0]}•${email.slice(at)}`;
  return `${local[0]}••••${local[local.length - 1]}${email.slice(at)}`;
}
