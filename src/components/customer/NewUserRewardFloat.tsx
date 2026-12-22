import { useEffect, useState } from "react";
import { Gift } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { customerVersion } from "@/lib/customerNavigation";
import { ME_REWARD_ALIAS, showRewardIcon, tierStatus, useRewardState } from "@/lib/newUserReward";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { NewUserPanel } from "@/pages/customer/CustomerRewardV2";

export const REWARD_PAGE = "/customer/reward-v2";
const HIDDEN_ON = ["/customer/auth", "/customer/support-chat", REWARD_PAGE];

/** Floating New User Reward icon, shown on every signed-in V2 customer screen. */
export default function NewUserRewardFloat() {
  const { pathname, search, hash, state } = useLocation();
  const { config, participants } = useRewardState();
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const me = participants.find((p) => p.alias === ME_REWARD_ALIAS);
  if (!me || customerVersion(pathname, search) !== "v2" || HIDDEN_ON.some((p) => pathname.startsWith(p))) return null;
  // Account pages (bank, security, settings) end in full-width buttons the icon would cover.
  if (pathname === "/customer/me") return null;
  if (!showRewardIcon(me, config, now) && !open) return null;
  const ready = config.tiers.filter((t) => tierStatus(me, t, config, now) === "ready").length;
  const isHome = pathname === "/customer/home-v2" || pathname === "/customer";
  const iconClass = "fixed bottom-24 right-[max(0.75rem,calc(50%-14rem+0.75rem))] z-40 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-white shadow-lg ring-4 ring-accent/25 transition-transform hover:scale-105";
  const label = ready ? `New User Reward, ${ready} ready to claim` : "New User Reward";
  const icon = <><Gift className="h-6 w-6" />{ready > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-white">{ready}</span>}</>;

  if (isHome) return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button type="button" aria-label={label} onClick={() => { setNow(Date.now()); setOpen(true); }} className={iconClass}>{icon}</button>
      <SheetContent side="bottom" aria-describedby={undefined} className="inset-x-auto left-1/2 max-h-[92dvh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-[28px] px-5 pb-6 pt-8 sm:pb-8">
        <span aria-hidden="true" className="absolute left-1/2 top-2.5 h-1 w-10 -translate-x-1/2 rounded-full bg-border" />
        <SheetTitle className="sr-only">7-Day Welcome Bonus</SheetTitle>
        <NewUserPanel me={me} config={config} now={now} onClose={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );

  return (
    <Link
      to={`${REWARD_PAGE}?${new URLSearchParams({ tab: "new-user", returnTo: `${pathname}${search}${hash}` })}`}
      state={{ rewardReturnState: state }}
      aria-label={label}
      className={iconClass}
    >
      {icon}
    </Link>
  );
}
