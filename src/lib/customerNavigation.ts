export type CustomerVersion = "v1" | "v2";

export function customerVersion(pathname: string, search = ""): CustomerVersion {
  return pathname.startsWith("/customer/") && (/-v2$/.test(pathname) || new URLSearchParams(search).get("version") === "v2") ? "v2" : "v1";
}

/** Carry the version through shared screens without changing their business behavior. */
export function customerDestination(to: string, version: CustomerVersion, sharedMe = false): string {
  if (version !== "v2" || !(to === "/customer" || to.startsWith("/customer/"))) return to;
  const url = new URL(to, "https://cardchat.local");
  const pages: Record<string, string> = {
    "/customer": "/customer/home-v2",
    "/customer/auth": "/customer/auth-v2",
    "/customer/me": "/customer/me-v2",
    "/customer/ranking": "/customer/ranking-v2",
    "/customer/rewards": "/customer/reward-v2",
  };
  const shared = sharedMe || url.searchParams.get("shared") === "1";
  url.pathname = url.pathname === "/customer/me" && shared ? url.pathname : pages[url.pathname] ?? url.pathname;
  if (!/-v2$/.test(url.pathname)) url.searchParams.set("version", "v2");
  return `${url.pathname}${url.search}${url.hash}`;
}