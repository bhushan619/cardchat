import { describe, expect, it } from "vitest";
import { aliasFor, inviteCodeError, maskEmail, passwordRules, passwordValid } from "@/lib/authV2";

describe("V2 sign-up rules", () => {
  it("needs 8+ characters, an uppercase letter and a number in a password", () => {
    expect(passwordRules("jasmine")).toEqual({ length: false, uppercase: false, number: false });
    expect(passwordValid("Jasmine1")).toBe(true);
    expect(passwordValid("jasmine12")).toBe(false);
    expect(passwordValid("Jasmineee")).toBe(false);
    expect(passwordValid("Jas1")).toBe(false);
  });

  it("gives the same six-character alias for the same account", () => {
    const alias = aliasFor("jasmine@gmail.com");
    expect(alias).toMatch(/^[A-Z0-9]{6}$/);
    expect(aliasFor(" Jasmine@Gmail.com ")).toBe(alias);
    expect(aliasFor("tolu@gmail.com")).not.toBe(alias);
  });

  it("accepts only a friend's six-character invite code", () => {
    expect(inviteCodeError("bdya12", "A734B2")).toBeNull();
    expect(inviteCodeError("BDYA1", "A734B2")).not.toBeNull();
    expect(inviteCodeError("a734b2", "A734B2")).toBe("You can't use your own alias.");
    expect(inviteCodeError("FULL00", "A734B2", ["FULL00"])).not.toBeNull();
  });

  it("masks the email shown to support", () => {
    expect(maskEmail("jasmine@gmail.com")).toBe("j••••e@gmail.com");
  });
});
