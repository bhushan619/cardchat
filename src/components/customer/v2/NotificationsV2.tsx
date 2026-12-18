import { ArrowLeft, Banknote, Bell, Check, CircleAlert, Gift, MessageSquareText, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Chip, v2RoundButton } from "@/components/customer/v2/V2Kit";
import { formatDateTime } from "@/lib/dateTime";
import {
  notificationCategory,
  notificationDate,
  notificationGroup,
  type NotificationCategory,
} from "@/lib/customerNotifications";
import type { AppNotification } from "@/lib/notifications";

const categories: { id: "all" | NotificationCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "orders", label: "Orders" },
  { id: "payouts", label: "Payouts" },
  { id: "offers", label: "Offers" },
  { id: "security", label: "Security" },
];

function NotificationIcon({ notification }: { notification: AppNotification }) {
  const category = notificationCategory(notification);
  const text = `${notification.title} ${notification.body}`.toLowerCase();
  if (category === "orders" && /agent|repl(?:y|ied)|message|chat/.test(text)) {
    return <span className="v2-notification-icon" data-tone="message"><MessageSquareText className="h-5 w-5" /></span>;
  }
  if (category === "orders") return <span className="v2-notification-icon" data-tone="order"><CircleAlert className="h-5 w-5" /></span>;
  if (category === "payouts") return <span className="v2-notification-icon" data-tone="payout"><Banknote className="h-5 w-5" /></span>;
  if (category === "security") return <span className="v2-notification-icon" data-tone="security"><ShieldCheck className="h-5 w-5" /></span>;
  return <span className="v2-notification-icon" data-tone="offer"><Gift className="h-5 w-5" /></span>;
}

export default function NotificationsV2({
  campaigns,
  reads,
  backTo,
  onOpen,
  onPreviewImage,
  onMarkAllRead,
}: {
  campaigns: AppNotification[];
  reads: string[];
  backTo: string;
  onOpen: (notification: AppNotification) => void;
  onPreviewImage: (notification: AppNotification) => void;
  onMarkAllRead: () => void;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCategory = searchParams.get("category");
  const activeCategory = categories.some(category => category.id === requestedCategory) ? requestedCategory as "all" | NotificationCategory : "all";
  const unread = campaigns.filter(notification => !reads.includes(notification.id)).length;
  const sorted = [...campaigns].sort((a, b) => notificationDate(b).getTime() - notificationDate(a).getTime());
  const filtered = activeCategory === "all" ? sorted : sorted.filter(notification => notificationCategory(notification) === activeCategory);
  const groups = [
    { id: "today", label: "Today", items: filtered.filter(notification => notificationGroup(notification) === "today") },
    { id: "earlier", label: "Earlier", items: filtered.filter(notification => notificationGroup(notification) === "earlier") },
  ];

  const selectCategory = (category: "all" | NotificationCategory) => {
    setSearchParams(previous => {
      const next = new URLSearchParams(previous);
      if (category === "all") next.delete("category");
      else next.set("category", category);
      return next;
    }, { replace: true });
  };

  return (
    <main className="v2-notifications min-h-full pb-6">
      <header className="flex items-center gap-3 px-5 pb-4 pt-4">
        <Link to={backTo} aria-label="Back to Home" className={v2RoundButton}><ArrowLeft className="h-5 w-5" /></Link>
        <h1 className="min-w-0 flex-1 text-xl font-bold tracking-tight">Notifications</h1>
        <button
          type="button"
          className="flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-primary disabled:opacity-40"
          disabled={!unread}
          onClick={onMarkAllRead}
        >
          <Check className="h-4 w-4" />Mark all read
        </button>
        <p className="sr-only" aria-live="polite">{unread} unread notifications</p>
      </header>

      <nav aria-label="Notification categories" className="flex gap-2 overflow-x-auto px-5 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {categories.map(category => (
          <Chip key={category.id} active={activeCategory === category.id} onClick={() => selectCategory(category.id)}>
            {category.label}
          </Chip>
        ))}
      </nav>

      {filtered.length === 0 ? (
        <div className="mx-4 rounded-[26px] bg-card px-6 py-14 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary"><Bell className="h-6 w-6" /></span>
          <h2 className="mt-4 text-base font-semibold">No notifications yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">New updates will appear here.</p>
        </div>
      ) : (
        <div className="mx-4 overflow-hidden rounded-[26px] bg-card shadow-sm">
          {groups.filter(group => group.items.length > 0).map((group, index) => {
            const groupUnread = group.items.filter(notification => !reads.includes(notification.id)).length;
            return (
              <section key={group.id} aria-labelledby={`notification-group-${group.id}`} className={index > 0 ? "border-t" : ""}>
                <div className="flex items-center gap-2 px-4 pb-1 pt-4">
                  <h2 id={`notification-group-${group.id}`} className="text-sm font-semibold">{group.label}</h2>
                  {group.id === "today" && groupUnread > 0 && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{groupUnread} new</span>
                  )}
                </div>
                <div className="divide-y">
                  {group.items.map(notification => {
                    const date = notificationDate(notification);
                    const isUnread = !reads.includes(notification.id);
                    return (
                      <article key={notification.id} data-category={notificationCategory(notification)} className="px-4">
                        <button
                          type="button"
                          aria-label={`Open notification: ${notification.title}`}
                          className="flex w-full items-start gap-3 py-4 text-left"
                          onClick={() => onOpen(notification)}
                        >
                          <NotificationIcon notification={notification} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="min-w-0 text-[15px] font-semibold leading-5">{notification.title}</span>
                              <time dateTime={date.toISOString()} className="shrink-0 pt-0.5 text-[10px] leading-4 text-muted-foreground">{formatDateTime(date)}</time>
                            </span>
                            <span className="mt-1 block whitespace-normal break-words text-xs font-normal leading-5 text-muted-foreground">{notification.body}</span>
                          </span>
                          {isUnread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                        </button>
                        {notification.imageUrl && (
                          <button
                            type="button"
                            className="mb-4 w-full overflow-hidden rounded-2xl"
                            aria-label={`Preview image for ${notification.title}`}
                            onClick={() => onPreviewImage(notification)}
                          >
                            <img src={notification.imageUrl} alt={notification.title} className="max-h-44 w-full object-contain" />
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
