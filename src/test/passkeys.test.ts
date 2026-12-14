import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPasskeys, isPasskeySupported, removePasskey } from "@/lib/passkeys";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("passkey prototype storage", () => {
  it("returns an empty list for missing or malformed data", () => {
    expect(getPasskeys()).toEqual([]);
    localStorage.setItem("cc_customer_passkeys", "not-json");
    expect(getPasskeys()).toEqual([]);
  });

  it("removes only the selected credential", () => {
    localStorage.setItem("cc_customer_passkeys", JSON.stringify([
      { credentialId: "one", deviceName: "iPhone passkey", createdAt: "2026-12-14T00:00:00Z" },
      { credentialId: "two", deviceName: "Android passkey", createdAt: "2026-12-14T00:00:00Z" },
    ]));
    removePasskey("one");
    expect(getPasskeys().map((passkey) => passkey.credentialId)).toEqual(["two"]);
  });

  it("hides passkey controls when the platform has no authenticator", async () => {
    vi.stubGlobal("PublicKeyCredential", undefined);
    await expect(isPasskeySupported()).resolves.toBe(false);
  });
});
