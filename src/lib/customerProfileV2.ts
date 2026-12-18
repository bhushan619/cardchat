import { normalizeEmail } from "./emailNormalization";

export interface CustomerProfileV2 { name: string; email: string; whatsapp: string }
export const DEFAULT_PROFILE_V2: CustomerProfileV2 = { name: "John Doe", email: "johndoe@gmail.com", whatsapp: "" };
const KEY = "cc_customer_profile_v2";
let fallback: CustomerProfileV2 = DEFAULT_PROFILE_V2;

export function loadProfileV2(): CustomerProfileV2 {
  try { return JSON.parse(sessionStorage.getItem(KEY) || "null") ?? fallback; } catch { return fallback; }
}
export function saveProfileV2(profile: CustomerProfileV2) {
  fallback = profile;
  try { sessionStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* Current-tab prototype fallback. */ }
}
export function profileError(profile: CustomerProfileV2): string | null {
  if (!profile.name.trim()) return "Enter your name.";
  try { normalizeEmail(profile.email.trim()); } catch { return "Enter a valid email address."; }
  if (profile.whatsapp.trim() && !/^\+?[\d\s()-]{7,20}$/.test(profile.whatsapp.trim())) return "Enter a valid WhatsApp number with country code.";
  return null;
}
/** Preview only; never use this fixed code for live verification. */
export function profileCodeValid(code: string): boolean { return code === "123456"; }