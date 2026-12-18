import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import { PointsAmount } from "@/components/PointsAmount";
import { formatDateTime } from "@/lib/dateTime";
import NotificationPermissionBar from "@/components/customer/NotificationPermissionBar";
import { useRef, useState } from "react";
import { OrderDetail, OrderStatusBadge } from "@/components/customer/v2/OrdersV2";
import { BottomSheet } from "@/components/customer/sell/SellParts";
import { accountOrderView } from "@/lib/customerOrders";

import { blockAgent, unblockAgent, useBlockedAgents } from "@/lib/blockedAgents";
import { ArrowLeft, Send, Check, CheckCircle, ChevronRight, ChevronUp, ChevronDown, CreditCard, Clock, Loader2, Smile, Camera, XCircle, MoreVertical, Flag, ShieldBan, ShieldCheck, UserCheck, ShieldAlert, Ban } from "lucide-react";
import { Input } from "@/components/ui/input";
import { chatMessages } from "@/data/mock";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import itunesCardSample from "@/assets/itunes-card-sample.jpg";


type CustomerVisibleStatus = "order_created" | "order_processing" | "success" | "failed";

const ORDER_STATUS_CONFIG: Record<CustomerVisibleStatus, { label: string; color: string; bg: string; icon: typeof Clock }> = {
  order_created:    { label: "Order Created",    color: "text-primary",     bg: "bg-primary/10",     icon: Clock },
  order_processing: { label: "Order Processing", color: "text-warning",     bg: "bg-warning/10",     icon: Loader2 },
  success:          { label: "Success",           color: "text-success",     bg: "bg-success/10",     icon: CheckCircle },
  failed:           { label: "Failed",            color: "text-destructive", bg: "bg-destructive/10", icon: XCircle },
};

const STATUS_ORDER: CustomerVisibleStatus[] = [
  "order_created",
  "order_processing",
  "success",
];

const TIMELINE_STEPS: { event: string; time: string }[] = [
  { event: "Order created",    time: "18/03/2026 · 10:37 AM" },
  { event: "Order processing", time: "18/03/2026 · 10:38 AM" },
  { event: "Success",          time: "18/03/2026 · 10:40 AM" },
];

type PinnedOrder = {
  id: string;
  cardType: string;
  amount: string;
  rate: string;
  payout: string;
  status: CustomerVisibleStatus;
};

const PINNED_ORDERS: PinnedOrder[] = [
  { id: "ORD-20260318-001", cardType: "iTunes US",  amount: "$200", rate: "680", payout: "136,000", status: "success" },
  { id: "ORD-20260318-002", cardType: "Amazon US",  amount: "$150", rate: "620", payout: "93,000",  status: "order_processing" },
  { id: "ORD-20260318-003", cardType: "Steam US",   amount: "$100", rate: "600", payout: "60,000",  status: "order_created" },
];


const REPORT_REASONS = [
  { value: "abusive", label: "Abusive or offensive language" },
  { value: "scam", label: "Scam or fraud attempt" },
  { value: "off_platform", label: "Asking to trade off-platform" },
  { value: "personal_info", label: "Requesting personal / banking details" },
  { value: "spam", label: "Spam or unwanted content" },
  { value: "other", label: "Something else" },
];


export default function CustomerChatView({ onBack }: { onBack: () => void }) {
  const { navigate, version } = useCustomerNavigation();
  const v2 = version === "v2";
  const { isBlocked } = useBlockedAgents();
  const [message, setMessage] = useState("");
  const [showOrder, setShowOrder] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(PINNED_ORDERS[0].id);
  const [expanded, setExpanded] = useState(true);

  // Safety: report / block / unblock
  const [agentName] = useState("CardChat Support");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportMessageId, setReportMessageId] = useState<string | null>(null);
  const [reportedIds, setReportedIds] = useState<string[]>([]);
  const [reason, setReason] = useState(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [alsoBlock, setAlsoBlock] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockedNotice, setBlockedNotice] = useState<string | null>(null);
  const agentBlocked = isBlocked(agentName);

  const reportedMessage = chatMessages.find(m => String(m.id) === reportMessageId);

  const openReport = (messageId?: string) => {
    setReportMessageId(messageId ? String(messageId) : null);
    setReason(REPORT_REASONS[0].value);
    setDetails("");
    setAlsoBlock(false);
    setReportOpen(true);
  };

  // Long-press (touch devices) to report a message
  const longPressTimer = useRef<number | null>(null);
  const cancelLongPress = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };
  const startLongPress = (messageId: string) => {
    cancelLongPress();
    longPressTimer.current = window.setTimeout(() => {
      if (navigator.vibrate) navigator.vibrate(15);
      openReport(messageId);
    }, 500);
  };



  const doBlock = (name: string) => {
    blockAgent(name);
    toast.success(`${name} blocked`, {
      description: "Pick another agent to continue trading.",
    });
    navigate("/customer/contacts");
  };

  const doUnblock = (name: string) => {
    unblockAgent(name);
    toast.success(`${name} unblocked`);
  };

  const submitReport = () => {
    const label = REPORT_REASONS.find(r => r.value === reason)?.label ?? "Report";
    if (reportMessageId) setReportedIds(ids => [...ids, reportMessageId]);
    setReportOpen(false);
    toast.success("Report submitted", {
      description: `${label} — our safety team will review this within 24 hours.`,
    });
    if (alsoBlock) doBlock(agentName);
  };

  const confirmBlock = () => {
    setBlockOpen(false);
    doBlock(agentName);
  };


  const selectedOrder = PINNED_ORDERS.find(o => o.id === selectedOrderId) ?? PINNED_ORDERS[0];
  const orderStatus = selectedOrder.status;
  const statusConfig = ORDER_STATUS_CONFIG[orderStatus];
  const currentIdx = STATUS_ORDER.indexOf(orderStatus);

  return (
    <div className="relative flex flex-col h-[100dvh] max-w-md mx-auto bg-background border-x">
      <NotificationPermissionBar />
      {/* Header */}
      <header className={v2 ? "flex items-center gap-3 px-5 py-4 border-b bg-card shrink-0" : "flex items-center gap-3 px-4 py-3 border-b bg-card shrink-0"}>
        <button onClick={onBack} aria-label="Back" className={v2 ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary" : undefined}><ArrowLeft className="w-5 h-5" /></button>
        <div className="relative w-9 h-9 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
          <span className="text-accent font-bold text-sm">{agentName[0]}</span>
          {v2 && !agentBlocked && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-success" />}
        </div>
        <div className="flex-1 min-w-0">
          <p className={v2 ? "flex items-center gap-1 text-base font-semibold" : "text-sm font-semibold truncate"}>{agentName}{v2 && <CheckCircle className="h-4 w-4 shrink-0 text-success" />}</p>
          <p className={`text-[10px] ${agentBlocked ? "text-destructive" : "text-accent"}`}>
            {agentBlocked ? "Blocked" : v2 ? "Online · Official support" : "Online"}
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Chat options"
              className={v2 ? "flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:text-foreground" : "w-8 h-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"}
            >
              <MoreVertical className={v2 ? "h-5 w-5 rotate-90" : "w-4 h-4"} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={() => openReport()}>
              <Flag className="w-4 h-4 mr-2" />
              Report inappropriate content
            </DropdownMenuItem>
            {agentBlocked ? (
              <DropdownMenuItem onClick={() => doUnblock(agentName)}>
                <ShieldCheck className="w-4 h-4 mr-2 text-success" />
                Unblock agent
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setBlockOpen(true)}
              >
                <ShieldBan className="w-4 h-4 mr-2" />
                Block agent
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => navigate("/customer/contacts")}>
              <UserCheck className="w-4 h-4 mr-2" />
              Choose another agent
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

      </header>

      {blockedNotice && (
        <div className="flex items-start gap-2 px-4 py-2 bg-success/10 border-b border-success/20 shrink-0">
          <UserCheck className="w-3.5 h-3.5 text-success mt-0.5 shrink-0" />
          <p className="text-[11px] text-success flex-1">{blockedNotice}</p>
          <button onClick={() => setBlockedNotice(null)} className="text-[11px] text-muted-foreground">✕</button>
        </div>
      )}


      {/* Pinned Orders (sticky, multi) */}
      {v2 ? (
        <section aria-label="Chat orders" className="shrink-0 border-b bg-card py-3">
          <div className="mb-3 flex items-center justify-between px-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><CreditCard className="h-4 w-4 text-primary" />Active orders <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{PINNED_ORDERS.length}</span></h2>
            <button type="button" onClick={() => setExpanded(e => !e)} className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">{expanded ? "Hide" : "Show"}{expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
          </div>
          {expanded && <>
            <div className="flex gap-2.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
              {PINNED_ORDERS.map(o => (
                <button type="button" key={o.id} aria-label={`Select order ${o.id}`} aria-pressed={o.id === selectedOrderId} onClick={() => setSelectedOrderId(o.id)} className={`w-[235px] shrink-0 rounded-[20px] border p-3 text-left ${o.id === selectedOrderId ? "border-primary bg-primary/5" : "border-transparent bg-secondary"}`}>
                  <span className="flex items-center justify-between gap-2"><b className="text-sm">#{o.id.slice(-6)}</b><OrderStatusBadge status={o.status} /></span>
                  <span className="mt-2 block text-xs text-muted-foreground">{o.cardType} · {o.amount} · <PointsAmount value={o.rate} /></span>
                  <span className="mt-1 block text-sm text-muted-foreground">Payout <b className="text-foreground"><PointsAmount value={o.payout} /></b></span>
                </button>
              ))}
            </div>
            <div className="mx-5 mt-1 rounded-[20px] bg-secondary p-3">
              <div className="flex items-center gap-1.5" aria-label="Order progress">
                {STATUS_ORDER.map((status, i) => (
                  <div key={status} className="flex min-w-0 flex-1 items-center gap-1">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${i <= currentIdx ? "bg-success text-success-foreground" : "bg-background text-muted-foreground"}`}>{i <= currentIdx ? <Check className="h-3 w-3" /> : <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />}</span>
                    <span className="text-[10px] font-bold">{["Created", "Processing", "Success"][i]}</span>
                    {i < STATUS_ORDER.length - 1 && <span className={`h-0.5 min-w-1 flex-1 ${i < currentIdx ? "bg-success" : "bg-border"}`} />}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="break-all text-[11px] text-muted-foreground">#{selectedOrder.id}</span>
                <button type="button" onClick={() => setShowOrder(true)} className="flex shrink-0 items-center gap-1 text-xs font-bold text-primary">View details<ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          </>}
        </section>
      ) : <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b px-3 pt-2 pb-2 shrink-0">
        <div className="flex items-center justify-between mb-1.5 px-1">
          <p className="text-[11px] font-semibold text-muted-foreground">
            📌 Active Orders <span className="text-accent">({PINNED_ORDERS.length})</span>
          </p>
          <button
            onClick={() => setExpanded(e => !e)}
            className="text-[10px] text-muted-foreground hover:text-foreground"
          >
            {expanded ? "Collapse" : "Expand"}
          </button>
        </div>

        {/* Horizontal scroll list of order chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x snap-mandatory">
          {PINNED_ORDERS.map(o => {
            const cfg = ORDER_STATUS_CONFIG[o.status];
            const Icon = cfg.icon;
            const active = o.id === selectedOrderId;
            return (
              <button
                key={o.id}
                onClick={() => { setSelectedOrderId(o.id); setExpanded(true); }}
                className={`snap-start shrink-0 min-w-[200px] text-left rounded-lg border p-2 transition-colors ${active ? "border-accent bg-accent/5" : "border-border bg-card hover:border-accent/40"}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-[11px] font-semibold truncate">#{o.id.slice(-6)}</p>
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full ${cfg.bg} ${cfg.color} text-[9px]`}>
                    <Icon className={`w-2.5 h-2.5 ${o.status === "order_processing" ? "animate-spin" : ""}`} />
                    {cfg.label}
                  </span>
                </div>
                <p className="text-[10px] text-muted-foreground truncate">{o.cardType} · {o.amount} · <PointsAmount value={o.rate} /></p>
                <p className="text-[10px] font-medium text-accent mt-0.5">Payout <PointsAmount value={o.payout} /></p>
              </button>
            );
          })}
        </div>

        {/* Expanded detail for selected order */}
        {expanded && (
          <div className="mt-2 rounded-lg border border-accent/30 bg-accent/5 p-2.5 animate-slide-up">
            <div className="flex items-center gap-1 mb-2">
              {STATUS_ORDER.map((s, i) => (
                <div key={s} className="flex items-center gap-1 flex-1">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${i <= currentIdx ? "bg-accent" : "bg-muted-foreground/30"}`} />
                  {i < STATUS_ORDER.length - 1 && (
                    <div className={`h-0.5 flex-1 rounded ${i < currentIdx ? "bg-accent" : "bg-muted-foreground/20"}`} />
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-[10px] text-muted-foreground">
                #{selectedOrder.id} · {statusConfig.label}
              </p>
              <Button size="sm" variant="outline" className="h-6 text-[10px] px-2" onClick={() => setShowOrder(true)}>
                View Details
              </Button>
            </div>
          </div>
        )}
      </div>}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {chatMessages.map(msg => {
          if (msg.isOrder) {
            return (
              <div key={msg.id} className="bg-accent/5 border border-accent/20 rounded-lg p-3 text-center">
                <p className="text-xs text-accent font-medium">{msg.text}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{formatDateTime(msg.time)}</p>
              </div>
            );
          }
          const isAgent = msg.sender !== "customer";
          const isReported = reportedIds.includes(String(msg.id));
          const canReport = isAgent && !isReported;
          return (
            <div key={msg.id} className={msg.sender === "customer" ? "flex justify-end" : "flex justify-start"}>
              <div className="group flex items-center gap-1 max-w-[85%]">
                <div
                  className={msg.sender === "customer" ? "chat-bubble-self" : "chat-bubble-other"}
                  onTouchStart={canReport ? () => startLongPress(String(msg.id)) : undefined}
                  onTouchEnd={canReport ? cancelLongPress : undefined}
                  onTouchMove={canReport ? cancelLongPress : undefined}
                  onContextMenu={canReport ? (e) => { e.preventDefault(); openReport(String(msg.id)); } : undefined}
                >
                  {msg.image ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImage(itunesCardSample)}
                      className="block rounded-lg overflow-hidden bg-muted focus:outline-none focus:ring-2 focus:ring-accent"
                    >
                      <img
                        src={itunesCardSample}
                        alt="Customer-sent gift card"
                        loading="lazy"
                        width={1024}
                        height={1024}
                        className="w-56 h-40 object-cover"
                      />
                    </button>
                  ) : (
                    <p>{msg.text}</p>
                  )}
                  <div className="flex items-center justify-end gap-1 mt-1">
                    {isReported && (
                      <span className="inline-flex items-center gap-1 text-[9px] text-destructive">
                        <ShieldAlert className="w-2.5 h-2.5" /> Reported
                      </span>
                    )}
                    <p className="text-[10px] text-muted-foreground text-right">{formatDateTime(msg.time)}</p>
                  </div>
                </div>
                {canReport && (
                  <button
                    type="button"
                    aria-label="Report this message"
                    onClick={() => openReport(String(msg.id))}
                    className="shrink-0 w-7 h-7 rounded-full border border-border bg-card flex items-center justify-center text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 active:scale-95 transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5" />

                  </button>
                )}
              </div>
            </div>
          );
        })}


        {(currentIdx >= 2) && (
          <div className="bg-success/10 border border-success/30 rounded-lg p-3 text-center">
            <p className="text-xs text-success font-semibold">✅ <PointsAmount value={136000} /> has been added to your wallet</p>
            <p className="text-[10px] text-muted-foreground mt-1">10:40 AM</p>
          </div>
        )}


        {orderStatus === "failed" && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-center animate-slide-up">
            <p className="text-xs text-destructive font-semibold">❌ Order Failed — Please contact support</p>
            <p className="text-[10px] text-muted-foreground mt-1">10:40 AM</p>
          </div>
        )}
      </div>

      {/* Image Preview Lightbox */}
      {previewImage && (
        <div
          className="absolute inset-0 bg-foreground/80 flex items-center justify-center z-50 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            onClick={() => setPreviewImage(null)}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-background/20 text-background flex items-center justify-center"
          >
            ✕
          </button>
          <img src={previewImage} alt="Card preview" className="max-w-full max-h-full rounded-lg object-contain" />
        </div>
      )}

      {/* Order Details Modal */}
      {showOrder && v2 && (
        <BottomSheet label="Order details" onClose={() => setShowOrder(false)}>
          <OrderDetail order={accountOrderView({ id: selectedOrder.id, cardType: selectedOrder.cardType, totalFaceValue: selectedOrder.amount, rate: selectedOrder.rate, totalPayout: selectedOrder.payout, status: selectedOrder.status, date: "2026-03-18T10:37:00", bank: "" })} onBack={() => setShowOrder(false)} onSupport={() => setShowOrder(false)} />
        </BottomSheet>
      )}
      {showOrder && !v2 && (
        <div className="absolute inset-0 bg-foreground/40 flex items-end z-50">
          <div className="w-full max-w-md mx-auto bg-card rounded-t-2xl p-5 space-y-4 animate-slide-up max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-heading font-bold">Order Details</h3>
              <button onClick={() => setShowOrder(false)} className="text-muted-foreground">✕</button>
            </div>

            <div className="bg-accent/5 border border-accent/20 rounded-lg p-4 space-y-1 text-center">
              <p className="text-xs text-muted-foreground">Order ID</p>
              <p className="text-sm font-heading font-bold">#{selectedOrder.id}</p>
              <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full ${statusConfig.bg} ${statusConfig.color} text-xs font-medium`}>
                {statusConfig.label}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Card Details</p>
              <div className="bg-muted/50 rounded-xl p-3 space-y-2">
                {[
                  { label: "Card Type", value: selectedOrder.cardType },
                  { label: "Amount", value: selectedOrder.amount },
                  { label: "Card Rate", value: <PointsAmount value={selectedOrder.rate} /> },
                  { label: "Payout", value: <PointsAmount value={selectedOrder.payout} /> },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-xs font-medium">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>


            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Timeline</p>
              <div className="space-y-3 pl-3 border-l-2 border-accent/20">
                {TIMELINE_STEPS.map((step, i) => (
                  <div key={i} className="relative pl-4">
                    <div className={`absolute -left-[9px] top-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center ${i <= currentIdx ? "bg-accent border-accent" : "bg-card border-muted-foreground"}`}>
                      {i <= currentIdx && <CheckCircle className="w-2.5 h-2.5 text-accent-foreground" />}
                    </div>
                    <p className="text-xs font-medium">{step.event}</p>
                    <p className="text-[10px] text-muted-foreground">{formatDateTime(step.time)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Report Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Flag className="w-4 h-4 text-destructive" />
              Report inappropriate content
            </DialogTitle>
            <DialogDescription className="text-xs">
              Reports are confidential and reviewed by the CardChat safety team.
            </DialogDescription>
          </DialogHeader>

          {reportedMessage && (
            <div className="rounded-lg border bg-muted/50 p-2.5">
              <p className="text-[10px] text-muted-foreground mb-1">Reported message · {formatDateTime(reportedMessage.time)}</p>
              <p className="text-xs line-clamp-3">
                {reportedMessage.image ? "📷 Image attachment" : reportedMessage.text}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-semibold">Why are you reporting this?</p>
            <RadioGroup value={reason} onValueChange={setReason} className="space-y-1.5">
              {REPORT_REASONS.map(r => (
                <div key={r.value} className="flex items-center gap-2">
                  <RadioGroupItem value={r.value} id={`reason-${r.value}`} />
                  <Label htmlFor={`reason-${r.value}`} className="text-xs font-normal cursor-pointer">
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <Textarea
            placeholder="Add more details (optional)"
            value={details}
            onChange={e => setDetails(e.target.value.slice(0, 500))}
            maxLength={500}
            className="text-xs min-h-[70px]"
          />

          <label className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={alsoBlock}
              onChange={e => setAlsoBlock(e.target.checked)}
              className="mt-0.5 accent-current"
            />
            <span className="text-[11px]">
              Also block <strong>{agentName}</strong> and pick another agent myself
            </span>
          </label>

          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="w-full" onClick={submitReport}>Submit report</Button>
            <Button variant="ghost" className="w-full" onClick={() => setReportOpen(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Block Dialog */}
      <Dialog open={blockOpen} onOpenChange={setBlockOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <ShieldBan className="w-4 h-4 text-destructive" />
              Block {agentName}?
            </DialogTitle>
            <DialogDescription className="text-xs">
              You won't be able to chat with this agent until you unblock them. We'll take
              you to the agents list so you can choose who to trade with next. You can
              unblock this agent anytime from that list.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button variant="destructive" className="w-full" onClick={confirmBlock}>
              Block & choose another agent
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setBlockOpen(false)}>Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>





      {/* Chat Input */}
      <div className="border-t bg-card shrink-0">
        {agentBlocked ? (
          <div className="flex items-center gap-2.5 px-3 py-3">
            <Ban className="w-4 h-4 text-destructive shrink-0" />
            <p className="text-[11px] text-muted-foreground flex-1 leading-tight">
              You blocked <strong className="text-foreground">{agentName}</strong>. Unblock to send messages, or pick another agent.
            </p>
            <button
              onClick={() => doUnblock(agentName)}
              className="shrink-0 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-muted hover:bg-muted/70 transition-colors"
            >
              Unblock
            </button>
            <button
              onClick={() => navigate("/customer/contacts")}
              className="shrink-0 text-[11px] font-semibold px-3 py-1.5 rounded-full bg-accent text-accent-foreground"
            >
              Choose agent
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-3">
            <Input
              placeholder="Type a message..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              className="flex-1 border-0 bg-muted"
            />
            <button className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors shrink-0">
              <Camera className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition-colors shrink-0">
              <Smile className="w-4 h-4" />
            </button>
            <button className="w-9 h-9 rounded-full bg-accent flex items-center justify-center shrink-0">
              <Send className="w-4 h-4 text-accent-foreground" />
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
