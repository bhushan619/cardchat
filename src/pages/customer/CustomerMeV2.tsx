import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronRight, Copy, Eye, EyeOff, Gift, Headset, Landmark, LogOut, Pencil, Settings, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import CustomerLayout from "@/components/customer/CustomerLayout";
import { Points } from "@/components/customer/sell/SellParts";
import { OrderStatusBadge, OrderTile } from "@/components/customer/v2/OrdersV2";
import { ACCOUNT_ORDERS, orderViews } from "@/lib/customerOrders";
import { loadSellOrders } from "@/lib/sellFlow";
import { primaryPill, RankBadge, TierCard } from "@/components/customer/ranking/RankingParts";
import { walletBalance } from "@/data/mock";
import { creditedTotal, ME_REWARD_ALIAS, useRewardState } from "@/lib/newUserReward";
import { bestFinish, compactVolume, highestAward, ME_ALIAS, MY_HISTORY, tierLevel } from "@/lib/rankingV2";
import { cn } from "@/lib/utils";
import EditProfileV2 from "@/components/customer/account/EditProfileV2";
import { loadProfileV2, saveProfileV2 } from "@/lib/customerProfileV2";
import { maskEmail } from "@/lib/authV2";

const CURRENT_ME = "/customer/me?shared=1&version=v2";
const RANKING = "/customer/ranking-v2";


/** New-version Me page beside the current one; its sections open the current Me page's screens. */
export default function CustomerMeV2() {
  const { navigate, destination, version } = useCustomerNavigation();
  const [shown, setShown] = useState(true);
  const [profile, setProfile] = useState(loadProfileV2);
  const [editing, setEditing] = useState(false);
  const rewardMe = useRewardState().participants.find((p) => p.alias === ME_REWARD_ALIAS);
  const rewardCredit = rewardMe ? creditedTotal(rewardMe) : 0;
  const openSection = (section: string) => navigate(CURRENT_ME, { state: { openSection: section } });
  const [recentOrders] = useState(() => orderViews(ACCOUNT_ORDERS, loadSellOrders(), Date.now()).slice(0, 3));
  const topAward = highestAward(MY_HISTORY);
  const topFinish = bestFinish(MY_HISTORY);

  const shortcuts = [
    { label: "Bank accounts", icon: Landmark, onClick: () => openSection("bank") },
    { label: "Security", icon: ShieldCheck, onClick: () => openSection("security") },
    { label: "App settings", icon: Settings, onClick: () => openSection("settings") },
    { label: "User guide", icon: BookOpen, onClick: () => navigate("/customer/guide") },
  ];

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(ME_ALIAS);
      toast.success("ID copied");
    } catch {
      toast.error("Could not copy the ID");
    }
  };

  return (
    <CustomerLayout>
      <div className="relative px-5 pb-8 pt-6">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-accent/15 to-transparent" />

        <header className="relative flex items-center gap-4">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent font-heading text-lg font-bold text-accent-foreground">
            {profile.name.split(" ").map((part) => part[0]).join("").slice(0, 2)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-2 font-heading text-xl font-bold">
              <span className="truncate">{profile.name}</span>
              <button type="button" onClick={() => setEditing(true)} aria-label="Edit profile" className="text-accent"><Pencil className="h-4 w-4" /></button>
            </p>
            <p className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
              <span>ID {ME_ALIAS}</span>
              <button type="button" aria-label="Copy ID" onClick={copyId}><Copy className="h-3.5 w-3.5" /></button>
              <span className="text-border">|</span>
              <span className="truncate">{maskEmail(profile.email)}</span>
            </p>
            {profile.whatsapp && <p className="mt-1 text-xs text-muted-foreground">WhatsApp · {profile.whatsapp}</p>}
          </div>
          <Link to={destination("/customer/chat")} aria-label="Contact support" className="rounded-full p-2 hover:bg-secondary"><Headset className="h-6 w-6" /></Link>
        </header>

        <section className="relative mt-7" aria-label="Available points">
          <p className="flex items-center gap-2.5 text-[14px] text-muted-foreground">
            Available points
            <button type="button" aria-label={shown ? "Hide points" : "Show points"} onClick={() => setShown((v) => !v)}>
              {shown ? <Eye className="h-[18px] w-[18px]" /> : <EyeOff className="h-[18px] w-[18px]" />}
            </button>
          </p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="font-heading text-4xl font-bold tracking-tight" data-testid="available-points">
              {shown ? <Points value={walletBalance + rewardCredit} /> : "••••••"}
            </p>
            <button type="button" onClick={() => openSection("wallet")} className={cn(primaryPill, "h-12 shrink-0")}>Withdraw</button>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">1 Point = 1 Naira</p>
        </section>

        <nav aria-label="Shortcuts" className="mt-7 grid grid-cols-4 gap-2">
          {shortcuts.map((s) => (
            <button key={s.label} type="button" onClick={s.onClick} className="flex flex-col items-center gap-2 text-center text-[12.5px] font-medium">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent"><s.icon className="h-5 w-5" /></span>
              {s.label}
            </button>
          ))}
        </nav>

        <section className="mt-8" aria-label="My orders">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold">My orders</h2>
            <button type="button" onClick={() => navigate("/customer/sell-v2?view=orders")} className="flex items-center gap-1 text-[15px] font-medium text-accent">
              View all <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <ul className="mt-2 divide-y">
            {recentOrders.map((o) => (
              <li key={o.id}>
                <button type="button" onClick={() => navigate(`/customer/sell-v2?view=orders&order=${encodeURIComponent(o.id)}`)} className="flex w-full items-center gap-3 py-3.5 text-left">
                  <OrderTile order={o} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[16px] font-medium">{o.title}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">{[o.faceValue, o.format].filter(Boolean).join(" · ")}</span>
                  </span>
                  <OrderStatusBadge status={o.status} />
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6" aria-label="Trading leaderboard">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-bold">Trading leaderboard</h2>
            <Link to={RANKING} className="flex items-center gap-1 text-[15px] font-medium text-accent">View ranking <ChevronRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-3 rounded-3xl bg-accent/10 p-5">
            <Link to={`${RANKING}?view=records`} className="flex items-center justify-between font-heading text-[16px] font-bold">
              Personal bests <ChevronRight className="h-4 w-4 text-accent" />
            </Link>
            <div className="mt-4 grid grid-cols-2 divide-x divide-border">
              <Link to={`${RANKING}?view=records`} className="flex items-center gap-3 pr-3">
                {topAward && <TierCard level={tierLevel(topAward.threshold)} width={64} label={compactVolume(topAward.threshold)} />}
                <span>
                  <span className="block text-[13px] text-muted-foreground">Volume tier</span>
                  <span className="block font-heading text-lg font-bold">{topAward?.times ?? 0} wins</span>
                </span>
              </Link>
              <Link to={`${RANKING}?view=records&tab=top10`} className="flex items-center gap-3 pl-4">
                {topFinish && <RankBadge rank={topFinish.rank} large />}
                <span>
                  <span className="block text-[13px] text-muted-foreground">Best rank</span>
                  <span className="block font-heading text-lg font-bold">{topFinish?.times ?? 0} wins</span>
                </span>
              </Link>
            </div>
          </div>
        </section>

        <Link to={destination("/customer/rewards")} className="mt-7 flex items-center gap-3">
          <Gift className="h-6 w-6 text-accent" />
          <span className="flex-1 text-[16px] font-medium">My rewards</span>
          <span className="flex items-center gap-1 text-[15px] text-muted-foreground">View history <ChevronRight className="h-4 w-4" /></span>
        </Link>

        <Link to="/customer/auth-v2?step=welcome" className="mt-7 flex h-12 items-center justify-center gap-2 rounded-full border text-[15px] font-semibold text-destructive">
          <LogOut className="h-4 w-4" /> Sign out
        </Link>
      </div>
      {editing && <EditProfileV2 profile={profile} onClose={() => setEditing(false)} onSave={next => { saveProfileV2(next); setProfile(next); setEditing(false); toast.success("Profile updated"); }} />}
    </CustomerLayout>
  );
}
