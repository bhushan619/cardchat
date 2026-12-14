export interface EmailProviderRule {
  provider: string;
  domains: readonly string[];
  removeDots: boolean;
  stripPlusSuffix: boolean;
  caseInsensitiveLocal: boolean;
}

// Keep provider behavior in data so production can load the same registry from configuration.
export const EMAIL_PROVIDER_RULES: readonly EmailProviderRule[] = [
  {
    provider: "Gmail",
    domains: ["gmail.com", "googlemail.com"],
    removeDots: true,
    stripPlusSuffix: true,
    caseInsensitiveLocal: true,
  },
  {
    provider: "Outlook/Hotmail",
    domains: ["outlook.com", "hotmail.com", "live.com"],
    removeDots: false,
    stripPlusSuffix: true,
    caseInsensitiveLocal: true,
  },
  {
    provider: "Yahoo",
    domains: ["yahoo.com", "ymail.com"],
    removeDots: false,
    stripPlusSuffix: false,
    caseInsensitiveLocal: true,
  },
];

export interface NormalizedEmailResult {
  original: string;
  normalized: string;
  provider: string;
}

function asciiDomain(domain: string): string {
  const hostname = new URL(`http://${domain}`).hostname;
  if (!hostname || hostname.includes("/")) throw new Error("Invalid email domain");
  return hostname.toLowerCase();
}

/** NFC first; only the domain is normalized for unknown providers. */
export function normalizeEmail(email: string): NormalizedEmailResult {
  const canonical = email.normalize("NFC");
  const at = canonical.lastIndexOf("@");
  if (at <= 0 || at === canonical.length - 1) throw new Error("Enter a valid email address");

  let local = canonical.slice(0, at);
  const domain = asciiDomain(canonical.slice(at + 1));
  const rule = EMAIL_PROVIDER_RULES.find((candidate) => candidate.domains.includes(domain));

  if (rule?.stripPlusSuffix) local = local.split("+", 1)[0];
  if (rule?.removeDots) local = local.replace(/\./g, "");
  if (rule?.caseInsensitiveLocal) local = local.toLowerCase();
  if (!local) throw new Error("Enter a valid email address");

  return {
    original: email,
    normalized: `${local}@${domain}`,
    provider: rule?.provider ?? "Default",
  };
}

export function isEmailVariation(email: string): boolean {
  try {
    const result = normalizeEmail(email);
    return result.original.normalize("NFC") !== result.normalized;
  } catch {
    return false;
  }
}
