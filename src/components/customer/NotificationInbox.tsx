import { formatDateTime } from "@/lib/dateTime";
import { useEffect, useState } from "react";
import { Bell, Megaphone, ArrowRight, CheckCheck, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { v2RoundButton } from "@/components/customer/v2/V2Kit";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppNotification, loadNotifications, scheduleUtc } from "@/lib/notifications";
import { INBOX_EVENT, readNotificationIds, saveNotificationRead, notificationPreference, visibleCampaigns } from "@/lib/customerNotifications";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import { getCustomerTags } from "@/lib/customerTags";
import NotificationsV2 from "@/components/customer/v2/NotificationsV2";

export default function NotificationInbox({ presentation = "bell" }: { presentation?: "bell" | "page" }) {
  const [reads, setReads] = useState<string[]>(readNotificationIds);
  const [campaigns, setCampaigns] = useState<AppNotification[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const { navigate, destination, version } = useCustomerNavigation();
  useEffect(() => {
    const refresh = () => {
      setReads(readNotificationIds());
      // The demo customer is VIP. Audience matching uses tag IDs, not aliases.
      const tags = getCustomerTags().filter(t => t.id === "vip").map(t => t.id);
      setCampaigns(visibleCampaigns(loadNotifications(), notificationPreference("Promotions & Campaigns", false), CURRENT_CUSTOMER_ALIAS, tags));
    };
    refresh();
    [INBOX_EVENT, "cc_notifications_changed", "customer-tags-updated"].forEach(e => window.addEventListener(e, refresh));
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.clearInterval(timer);
      [INBOX_EVENT, "cc_notifications_changed", "customer-tags-updated"].forEach(e => window.removeEventListener(e, refresh));
    };
  }, []);
  const unread = campaigns.filter(n => !reads.includes(n.id)).length;
  const tap = (n: AppNotification) => {
    saveNotificationRead(n.id);
    if (n.action === "native" && n.pathParam.startsWith("/customer")) { navigate(n.pathParam); }
    else if (["h5", "browser"].includes(n.action) && /^https:\/\//.test(n.pathParam)) window.open(n.pathParam, "_blank", "noopener,noreferrer");
  };
  const content = (
        <div className="overflow-y-auto flex-1">
          {campaigns.length === 0 && <div className="p-10 text-center text-muted-foreground"><Bell className="h-8 w-8 mx-auto mb-3" /><p>No notifications yet</p></div>}
          {campaigns.map(n => <article key={n.id} className="p-4 border-b last:border-0">
            <Button variant="ghost" className="w-full h-auto p-0 hover:bg-transparent hover:text-foreground whitespace-normal text-left justify-start items-start gap-3" onClick={() => tap(n)}>
              <span className="p-2 rounded-lg bg-warning/10 text-warning shrink-0"><Megaphone className="h-5 w-5" /></span>
              <span className="flex-1 min-w-0 space-y-1"><span className="block text-sm font-semibold">{n.title}</span><span className="block text-xs font-normal text-muted-foreground break-words">{n.body}</span><span className="block text-[10px] text-muted-foreground">{formatDateTime(new Date(n.sendType === "scheduled" ? scheduleUtc(n.sendAt) : n.createdAt || Date.now()))}</span></span>
              {!reads.includes(n.id) && <span className="notification-unread-dot mt-1 shrink-0" aria-label="Unread" />}
              {n.action !== "none" && <ArrowRight className="h-3 w-3 shrink-0 mt-1" />}
            </Button>
            {n.imageUrl && <Button variant="ghost" className="h-auto p-0 mt-3 w-full overflow-hidden" aria-label={`Preview image for ${n.title}`} onClick={() => { saveNotificationRead(n.id); setImage(n.imageUrl ?? null); }}><img src={n.imageUrl} alt={n.title} className="max-h-44 w-full object-contain rounded-lg" /></Button>}
          </article>)}
        </div>
  );
  const imagePreview = <Dialog open={!!image} onOpenChange={v => !v && setImage(null)}><DialogContent className="max-w-3xl w-[calc(100%_-_2rem)]"><DialogHeader><DialogTitle>Notification image</DialogTitle></DialogHeader>{image && <img src={image} alt="Campaign preview" className="w-full max-h-[70dvh] object-contain" />}</DialogContent></Dialog>;
  if (presentation === "page" && version === "v2") return <>
    <NotificationsV2
      campaigns={campaigns}
      reads={reads}
      backTo={destination("/customer")}
      onOpen={tap}
      onPreviewImage={notification => { saveNotificationRead(notification.id); setImage(notification.imageUrl ?? null); }}
      onMarkAllRead={() => campaigns.forEach(notification => saveNotificationRead(notification.id))}
    />
    {imagePreview}
  </>;
  if (presentation === "page") return <main className="pb-5">
    <header className="flex items-center gap-3 px-5 pb-3 pt-4">
      <Link to={destination("/customer")} aria-label="Back to Home" className={version === "v2" ? v2RoundButton : "inline-flex h-10 w-10 items-center justify-center rounded-lg border bg-card text-foreground"}><ArrowLeft className="h-5 w-5" /></Link>
      <div><h1 className="text-xl font-bold">Notifications</h1><p aria-live="polite" className="text-sm text-muted-foreground">{unread} unread</p></div>
    </header>
    <div className="border-b px-5 pb-3"><Button variant="ghost" disabled={!unread} onClick={() => campaigns.forEach(n => saveNotificationRead(n.id))}><CheckCheck className="mr-2 h-5 w-5" />Mark all read</Button></div>
    {content}{imagePreview}
  </main>;
  return <>
    {version === "v2" ? <Link to="/customer/notifications-v2" className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-card text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Notifications, ${unread} unread`}>
      <Bell className="h-5 w-5" />
      {unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] px-1">{unread > 99 ? "99+" : unread}</span>}
    </Link> : <Button asChild variant="outline" size="icon" className="relative shrink-0">
      <Link to="/customer/notifications" aria-label={`Notifications, ${unread} unread`}>
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-1 -top-1 min-w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] px-1">{unread > 99 ? "99+" : unread}</span>}
      </Link>
    </Button>}

    {imagePreview}
  </>;
}