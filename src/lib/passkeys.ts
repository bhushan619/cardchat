import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";

const STORAGE_KEY = "cc_customer_passkeys";

export interface StoredPasskey {
  credentialId: string;
  deviceName: string;
  createdAt: string;
  lastUsedAt?: string;
}

export function getPasskeys(): StoredPasskey[] {
  try {
    const parsed = JSON.parse(readLocalValue(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item?.credentialId === "string");
  } catch {
    return [];
  }
}

function savePasskeys(passkeys: StoredPasskey[]) {
  writeLocalValue(STORAGE_KEY, JSON.stringify(passkeys));
}

export function removePasskey(credentialId: string) {
  savePasskeys(getPasskeys().filter((passkey) => passkey.credentialId !== credentialId));
}

export async function isPasskeySupported(): Promise<boolean> {
  if (!window.isSecureContext || !window.PublicKeyCredential || !navigator.credentials) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

function randomBytes(length = 32): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(length));
  crypto.getRandomValues(bytes);
  return bytes;
}

function toBase64Url(buffer: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function currentDeviceName(): string {
  const platform = navigator.userAgent.includes("iPhone")
    ? "iPhone"
    : navigator.userAgent.includes("Android")
      ? "Android"
      : navigator.userAgent.includes("Mac")
        ? "Mac"
        : navigator.userAgent.includes("Windows")
          ? "Windows"
          : "This device";
  return `${platform} passkey`;
}

/** Prototype ceremony only; production must verify attestation on the server. */
export async function registerPasskey(email: string): Promise<StoredPasskey> {
  const credential = await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(),
      rp: { name: "CardChat", id: window.location.hostname },
      user: { id: randomBytes(), name: email, displayName: "CardChat Customer" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: {
        authenticatorAttachment: "platform",
        residentKey: "preferred",
        userVerification: "required",
      },
      timeout: 60_000,
      attestation: "none",
    },
  }) as PublicKeyCredential | null;
  if (!credential) throw new Error("Passkey registration was cancelled");

  const passkey: StoredPasskey = {
    credentialId: toBase64Url(credential.rawId),
    deviceName: currentDeviceName(),
    createdAt: new Date().toISOString(),
  };
  savePasskeys([...getPasskeys().filter((item) => item.credentialId !== passkey.credentialId), passkey]);
  return passkey;
}

/** Prototype ceremony only; production must verify challenge, origin and signature. */
export async function authenticateWithPasskey(): Promise<StoredPasskey> {
  const passkeys = getPasskeys();
  if (!passkeys.length) throw new Error("No passkey is registered on this device");
  const credential = await navigator.credentials.get({
    publicKey: {
      challenge: randomBytes(),
      rpId: window.location.hostname,
      allowCredentials: passkeys.map((passkey) => ({
        id: fromBase64Url(passkey.credentialId),
        type: "public-key",
        transports: ["internal"],
      })),
      userVerification: "required",
      timeout: 60_000,
    },
  }) as PublicKeyCredential | null;
  if (!credential) throw new Error("Biometric login was cancelled");

  const used = passkeys.find((passkey) => passkey.credentialId === toBase64Url(credential.rawId));
  if (!used) throw new Error("This passkey is not registered");
  const updated = { ...used, lastUsedAt: new Date().toISOString() };
  savePasskeys([...passkeys.filter((passkey) => passkey.credentialId !== used.credentialId), updated]);
  return updated;
}
