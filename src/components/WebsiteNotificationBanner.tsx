import { useState } from "react";
import { Megaphone, X } from "lucide-react";

const DISMISS_KEY = "cardchat_website_announcement_dismissed";

export default function WebsiteNotificationBanner() {
  const [visible, setVisible] = useState(
    () => sessionStorage.getItem(DISMISS_KEY) !== "true",
  );

  if (!visible) return null;

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "true");
    setVisible(false);
  };

  return (
    <section
      aria-label="Website announcement"
      className="border-b border-warning/20 bg-warning/10"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warning/15">
          <Megaphone className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
        </span>
        <p className="flex-1 text-xs leading-5 text-foreground/80 sm:text-center sm:text-sm">
          <span className="font-semibold text-foreground">Scheduled maintenance:</span>{" "}
          12-Dec-2026, 02:00–02:30 (UTC+4). Some services may be briefly unavailable.
        </p>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss website announcement"
          className="shrink-0 rounded-full p-1.5 text-muted-foreground hover:bg-warning/10 hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
