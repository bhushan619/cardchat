import { describe, expect, it } from "vitest";
import { mergeCustomerAliases, parseCustomerListCsv } from "@/lib/customerListUpload";

describe("customer list CSV imports", () => {
  it("imports, trims and uppercases valid six-character aliases", () => {
    expect(parseCustomerListCsv("alias\n a7x3kp \nK9M2BL\n").aliases).toEqual(["A7X3KP", "K9M2BL"]);
  });

  it("deduplicates aliases and reports invalid row numbers without importing them", () => {
    const result = parseCustomerListCsv("alias\nA7X3KP\nA7X3KP\nnot valid\nK9M2BL\n");
    expect(result.aliases).toEqual(["A7X3KP", "K9M2BL"]);
    expect(result.invalidRows).toEqual([4]);
    expect(result.duplicateCount).toBe(1);
  });

  it("requires the template's alias header", () => {
    expect(() => parseCustomerListCsv("customer\nA7X3KP\n")).toThrow('The first row must contain an "alias" header');
  });

  it("rejects a list containing no valid aliases", () => {
    expect(() => parseCustomerListCsv("alias\nSHORT\n")).toThrow("No valid six-character customer aliases found");
  });

  it("merges imports without duplicating existing recipients", () => {
    expect(mergeCustomerAliases(["A7X3KP"], ["a7x3kp", "K9M2BL"])).toEqual(["A7X3KP", "K9M2BL"]);
  });
});
