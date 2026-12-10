import { useEffect, useState } from "react";

export interface MaintenanceBannerConfig { message: string }

export const DEFAULT_BANNER: MaintenanceBannerConfig = {
  message: "The agent is not set for guest users. Please set it in the 'Settings' page.",
};
const KEY = "cardchat_maintenance_banner";
const EVENT = "cardchat-maintenance-banner";
export const MAX_BANNER_LENGTH = 200;

export function getBannerConfig(): MaintenanceBannerConfig {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return DEFAULT_BANNER;
    const p = JSON.parse(raw);
    return {
      message: typeof p.message === "string" ? p.message : DEFAULT_BANNER.message,
    };
  } catch { return DEFAULT_BANNER; }
}

export function saveBannerConfig(config: MaintenanceBannerConfig) {
  const message = config.message.trim().slice(0, MAX_BANNER_LENGTH);
  sessionStorage.setItem(KEY, JSON.stringify({ message }));
  window.dispatchEvent(new Event(EVENT));
}

export function shouldShowBanner(config: MaintenanceBannerConfig) {
  return config.message.trim().length > 0;
}

export function useBannerConfig() {
  const [config, setConfig] = useState(getBannerConfig);
  useEffect(() => {
    const update = () => setConfig(getBannerConfig());
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, []);
  return config;
}
