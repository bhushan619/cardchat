import { afterEach, describe, expect, it, vi } from "vitest";
import { readLocalValue, writeLocalValue } from "@/lib/browserStorage";
import { loadNotifications, saveNotifications } from "@/lib/notifications";

afterEach(() => vi.restoreAllMocks());

describe("storage capacity recovery", () => {
  it("keeps updated values in the current tab when storage is full", () => {
    localStorage.setItem("quota-test", "old");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    writeLocalValue("quota-test", "new");
    expect(readLocalValue("quota-test")).toBe("new");
  });

  it("loads and updates notifications without crashing when storage is full", () => {
    localStorage.removeItem("cc_notifications");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    const notifications = loadNotifications();
    expect(notifications.length).toBeGreaterThan(0);
    const updated = [{ ...notifications[0], title: "Recovered notification" }];
    saveNotifications(updated);
    expect(loadNotifications()[0].title).toBe("Recovered notification");
  });

  it("returns no stored value when browser storage access is denied", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    expect(readLocalValue("unavailable-test")).toBeNull();
  });
});