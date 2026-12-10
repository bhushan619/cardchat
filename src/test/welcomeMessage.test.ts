import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultWelcomeMessageSettings,
  getWelcomeMessageSettings,
  saveWelcomeMessageSettings,
} from "@/lib/welcomeMessage";

beforeEach(() => sessionStorage.clear());

describe("customer welcome message configuration", () => {
  it("is enabled with the CardChat sender label by default", () => {
    expect(getWelcomeMessageSettings()).toEqual(defaultWelcomeMessageSettings);
  });

  it("retains the sender label, message line breaks and switch state", () => {
    const settings = {
      enabled: false,
      senderLabel: "CardChat Support",
      message: "Welcome!\nTrade with us today.",
    };
    saveWelcomeMessageSettings(settings);
    expect(getWelcomeMessageSettings()).toEqual(settings);
  });

  it("uses safe defaults when saved configuration cannot be read", () => {
    sessionStorage.setItem("cc_customer_welcome_message_settings", "not-json");
    expect(getWelcomeMessageSettings()).toEqual(defaultWelcomeMessageSettings);
  });
});
