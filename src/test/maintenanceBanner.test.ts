import { describe, it, expect } from "vitest";
import { shouldShowBanner } from "@/lib/maintenanceBanner";

describe("shouldShowBanner", () => {
  it("shows the banner when a message is set", () => {
    expect(shouldShowBanner({ message: "Hi" })).toBe(true);
  });

  it("hides the banner when the message is empty", () => {
    expect(shouldShowBanner({ message: "  " })).toBe(false);
    expect(shouldShowBanner({ message: "" })).toBe(false);
  });
});
