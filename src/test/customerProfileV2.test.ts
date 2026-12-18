import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE_V2, profileCodeValid, profileError } from "@/lib/customerProfileV2";

describe("V2 profile rules", () => {
  it("requires a name", () => { expect(profileError({ ...DEFAULT_PROFILE_V2, name: " " })).toBe("Enter your name."); });
  it("requires a valid email", () => { expect(profileError({ ...DEFAULT_PROFILE_V2, email: "bad" })).toBe("Enter a valid email address."); });
  it("allows optional WhatsApp and rejects invalid numbers", () => {
    expect(profileError(DEFAULT_PROFILE_V2)).toBeNull();
    expect(profileError({ ...DEFAULT_PROFILE_V2, whatsapp: "+234 800 123 4567" })).toBeNull();
    expect(profileError({ ...DEFAULT_PROFILE_V2, whatsapp: "hello" })).not.toBeNull();
  });
  it("accepts only the stated prototype email code", () => { expect(profileCodeValid("1234")).toBe(true); expect(profileCodeValid("0000")).toBe(false); expect(profileCodeValid("123")).toBe(false); });
});