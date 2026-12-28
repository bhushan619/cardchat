import { beforeEach, describe, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import { hashPin, verifyAdminPin, verifyPin } from "@/lib/securePin";

beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto);
  localStorage.clear();
});

describe("admin Transaction PIN compatibility", () => {
  it("accepts a PIN created in Profile and rejects a different PIN", async () => {
    localStorage.setItem("adminPin_super_admin", await hashPin("012345"));
    expect(await verifyAdminPin("012345", "super_admin")).toBe(true);
    expect(await verifyAdminPin("012346", "super_admin")).toBe(false);
  });

  it("accepts an old User Management PIN and upgrades it to a hash", async () => {
    localStorage.setItem("adminPin_super_admin", "012345");
    expect(await verifyAdminPin("012345", "super_admin")).toBe(true);
    expect(localStorage.getItem("adminPin_super_admin")).toBe(await hashPin("012345"));
    expect(await verifyAdminPin("012345", "super_admin")).toBe(true);
  });

  it("does not authorize or replace a legacy PIN when the entered PIN is wrong", async () => {
    localStorage.setItem("adminPin_super_admin", "012345");
    expect(await verifyAdminPin("999999", "super_admin")).toBe(false);
    expect(localStorage.getItem("adminPin_super_admin")).toBe("012345");
  });

  it("rejects missing, malformed and other-role PINs", async () => {
    localStorage.setItem("adminPin_super_admin", await hashPin("012345"));
    expect(await verifyAdminPin("012345", "team_lead")).toBe(false);
    expect(await verifyAdminPin("12345", "super_admin")).toBe(false);
    localStorage.setItem("adminPin_super_admin", "invalid");
    expect(await verifyAdminPin("012345", "super_admin")).toBe(false);
  });

  it("keeps customer verification hash-only", async () => {
    expect(await verifyPin("012345", "012345")).toBe(false);
  });
});