const SETTINGS_KEY = "cc_customer_welcome_message_settings";

export const DEFAULT_WELCOME_MESSAGE = `Welcome to CardChat! 👋 Ready to sell your gift cards?

You can check the latest gift card rates on the homepage, then send your gift card here in the chat to start trading.

Or, you can tell us your card's brand, country, and value here, and our team will help you with a quote and guide you through the sale.

We’re here to help, 24/7. Available`;

export interface WelcomeMessageSettings {
  enabled: boolean;
  senderLabel: string;
  message: string;
}

export const defaultWelcomeMessageSettings: WelcomeMessageSettings = {
  enabled: true,
  senderLabel: "CardChat",
  message: DEFAULT_WELCOME_MESSAGE,
};

export function getWelcomeMessageSettings(): WelcomeMessageSettings {
  const saved = sessionStorage.getItem(SETTINGS_KEY);
  if (!saved) return { ...defaultWelcomeMessageSettings };

  try {
    const parsed = JSON.parse(saved) as Partial<WelcomeMessageSettings>;
    return {
      enabled: typeof parsed.enabled === "boolean" ? parsed.enabled : true,
      senderLabel: typeof parsed.senderLabel === "string" ? parsed.senderLabel : "CardChat",
      message: typeof parsed.message === "string" ? parsed.message : DEFAULT_WELCOME_MESSAGE,
    };
  } catch {
    return { ...defaultWelcomeMessageSettings };
  }
}

export function saveWelcomeMessageSettings(settings: WelcomeMessageSettings): void {
  sessionStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
