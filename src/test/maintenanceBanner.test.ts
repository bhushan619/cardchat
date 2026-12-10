import { describe, it, expect } from "vitest";
import { shouldShowBanner } from "@/lib/maintenanceBanner";
describe("shouldShowBanner", () => {
  it("shows only on selected pages", () => {
    expect(shouldShowBanner({ message: "Hi", pages: ["admin"] }, "admin")).toBe(true);
    expect(shouldShowBanner({ message: "Hi", pages: ["admin"] }, "website")).toBe(false);
  });
  it("hides an empty message", () => {
    expect(shouldShowBanner({ message: "  ", pages: ["website"] }, "website")).toBe(false);
  });
});
