import { describe, expect, it } from "vitest";
import { normalizeEmail } from "@/lib/emailNormalization";

describe("provider-aware email normalization", () => {
  it.each([
    ["JohnSmith@gmail.com", "johnsmith@gmail.com"],
    ["john.smith@gmail.com", "johnsmith@gmail.com"],
    ["johnsmith+promo1@gmail.com", "johnsmith@gmail.com"],
    ["j.o.h.n.s.m.i.t.h@googlemail.com", "johnsmith@googlemail.com"],
  ])("normalizes Gmail variation %s", (input, expected) => {
    expect(normalizeEmail(input).normalized).toBe(expected);
  });

  it("strips Outlook suffixes but preserves dots", () => {
    expect(normalizeEmail("John.Smith+news@Outlook.com").normalized).toBe("john.smith@outlook.com");
  });

  it("folds Yahoo case without stripping suffixes or dots", () => {
    expect(normalizeEmail("John.Smith+news@YMail.com").normalized).toBe("john.smith+news@ymail.com");
  });

  it("only lowercases the domain for unknown providers", () => {
    expect(normalizeEmail("John+News@CompanyDomain.com").normalized).toBe("John+News@companydomain.com");
  });

  it("preserves the exact original address", () => {
    expect(normalizeEmail("John.Smith@gmail.com").original).toBe("John.Smith@gmail.com");
  });

  it("uses NFC without removing accents", () => {
    expect(normalizeEmail("jose\u0301@Example.com").normalized).toBe("josé@example.com");
    expect(normalizeEmail("josé@example.com").normalized).not.toBe("jose@example.com");
  });

  it("converts internationalized domains to Punycode", () => {
    expect(normalizeEmail("User@bücher.de").normalized).toBe("User@xn--bcher-kva.de");
  });

  it("rejects missing local parts and domains", () => {
    expect(() => normalizeEmail("@gmail.com")).toThrow("Enter a valid email address");
    expect(() => normalizeEmail("person@")).toThrow("Enter a valid email address");
  });
});
