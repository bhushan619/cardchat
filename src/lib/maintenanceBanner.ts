import { useEffect, useState } from "react";

export type BannerPage = "website" | "admin";
export interface MaintenanceBannerConfig { message: string; pages: BannerPage[] }

export const BANNER_PAGES: { id: BannerPage; label: string; description: string }[] = [
  { id: "website", label: "Website", description: "Public landing page" },
  { id: "admin", label: "Admin panel", description: "All admin pages" },
];
export const DEFAULT_BANNER: MaintenanceBannerConfig = {
  message: "The agent is not set for guest users. Please set it in the 'Settings' page.",
  pages: ["website", "admin"],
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
      pages: Array.isArray(p.pages) ? p.pages.filter((x: string) => x === "website" || x === "admin") : DEFAULT_BANNER.pages,
    };
  } catch { return DEFAULT_BANNER; }
}

export function saveBannerConfig(config: MaintenanceBannerConfig) {
  const message = config.message.trim().slice(0, MAX_BANNER_LENGTH);
  sessionStorage.setItem(KEY, JSON.stringify({ message, pages: config.pages }));
  window.dispatchEvent(new Event(EVENT));
}

export function shouldShowBanner(config: MaintenanceBannerConfig, page: BannerPage) {
  return config.message.trim().length > 0 && config.pages.includes(page);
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
