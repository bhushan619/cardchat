import { useState } from "react";
import { Megaphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BannerPage, shouldShowBanner, useBannerConfig } from "@/lib/maintenanceBanner";

const DISMISS_KEY = "cardchat_website_announcement_dismissed";

export default function WebsiteNotificationBanner({ dismissalKey = DISMISS_KEY, page = "website" }: { dismissalKey?: string; page?: BannerPage }) {
  const config = useBannerConfig();
  const [visible, setVisible] = useState(
    () => sessionStorage.getItem(dismissalKey) !== "true",
  );

  if (!visible || !shouldShowBanner(config, page)) return null;

  const dismiss = () => {
    sessionStorage.setItem(dismissalKey, "true");
    setVisible(false);
  };

  return (
    <section
      aria-label="Website announcement"
      className="shrink-0 border-b border-warning/20 bg-warning/10"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warning/15">
          <Megaphone className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
        </span>
        <p className="flex-1 text-xs leading-5 text-foreground/80 sm:text-center sm:text-sm">
          {config.message}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={dismiss}
          aria-label="Dismiss website announcement"
          className="h-7 w-7 shrink-0 rounded-full text-muted-foreground hover:bg-warning/10 hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
