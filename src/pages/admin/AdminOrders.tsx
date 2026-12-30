import { formatDateTime } from "@/lib/dateTime";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import ProcessingTimes from "@/components/admin/ProcessingTimes";
import AdminLayout from "@/components/admin/AdminLayout";
import { useHorizontalDragScroll } from "@/hooks/useHorizontalDragScroll";
import { useIndependentOrders } from "@/hooks/useIndependentOrders";
import { resolveProcessingEntry, workflowOrders } from "@/lib/independentOrders";
import { orderMatchesSource } from "@/lib/adminListFilters";
import type { CompletedOrder } from "@/components/admin/OrderWizardModal";
import { Search, ChevronDown, ChevronUp, Download, Copy, CreditCard, Eye, EyeOff, Coins } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import PointsAmount from "@/components/admin/PointsAmount";
import { SelfServiceOrderDetails, SelfServiceStatusBadge } from "@/components/admin/SelfServiceOrders";
import { useSellOrders } from "@/hooks/useSellOrders";
import { useNow } from "@/lib/orderTiming";
import { adminSellOrderRow, selfServiceOrders } from "@/lib/sellFlow";
import { systemNairaRate } from "@/data/mock";

const statusColors: Record<string, string> = {
  pending_sale: "bg-warning/10 text-warning",
  pending: "bg-primary/10 text-primary",
  in_trade: "bg-accent/10 text-accent",
  order_cancelled: "bg-destructive/10 text-destructive",
  success: "bg-success/10 text-success",
};

const sourceConfig: Record<string, { label: string; className: string }> = {
  "in-app": { label: "In-App", className: "bg-primary/10 text-primary" },
  whatsapp: { label: "WhatsApp", className: "bg-emerald-500/10 text-emerald-600" },
  "self-service": { label: "Self-service", className: "bg-accent/10 text-accent" },
};

const transferStatusConfig: Record<string, { label: string; className: string }> = {
  pending: { label: "Pending", className: "bg-amber-500/10 text-amber-600" },
  processing: { label: "Processing", className: "bg-blue-500/10 text-blue-600" },
  successful: { label: "Transferred", className: "bg-emerald-500/10 text-emerald-600" },
  failed: { label: "Failed", className: "bg-rose-500/10 text-rose-600" },
  not_transferred: { label: "Not Transferred", className: "bg-muted text-muted-foreground" },
};

interface OrderDetail {
  cardFormat: string;
  agent: string;
  timeline: { event: string; time: string }[];
  creationTime: string;
  cardFaceValue: number;
  cardNumber: string;
  cardCode: string;
  cardImage?: string;
  orderReceivingTime: string;
  orderFaceValue: number;
  orderUnitPrice: number;
  orderAmount: number;
  nairaRate: number;
  settlementCoin: string;
  settleFaceValue: number;
  settleRate: number;
  settlementAmount: number;
  buyerNickname: string;
  cardStatus: string;
  checked: string;
  createTime: string;
}

const mockOrderDetails: Record<string, OrderDetail> = {
  "ORD-20260318-001": {
    cardFormat: "Physical",
    agent: "Mike Agent",
    timeline: [
      { event: "Order created", time: "18/03/2026 · 10:37 AM" },
      { event: "Cards verified", time: "18/03/2026 · 10:38 AM" },
      { event: "Settled", time: "18/03/2026 · 10:40 AM" },
      { event: "Payment sent", time: "18/03/2026 · 10:42 AM" },
    ],
    creationTime: "18/03/2026 · 10:37 AM",
    cardFaceValue: 200,
    cardCode: "ORD-20260318-001",
    cardNumber: "4539129876543210",
    orderReceivingTime: "18/03/2026 · 10:37 AM",
    orderFaceValue: 200,
    orderUnitPrice: 680,
    orderAmount: 136000,
    nairaRate: 289,
    settlementCoin: "USD",
    settleFaceValue: 200,
    settleRate: 680,
    settlementAmount: 136000,
    buyerNickname: "Liu Yang",
    cardStatus: "Verified",
    checked: "Yes",
    createTime: "18/03/2026 · 10:37 AM",
  },
  "ORD-20260318-002": {
    cardFormat: "E-Code",
    agent: "Tunde Agent",
    timeline: [
      { event: "Order created", time: "18/03/2026 · 09:15 AM" },
      { event: "Cards submitted", time: "18/03/2026 · 09:20 AM" },
    ],
    creationTime: "18/03/2026 · 09:15 AM",
    cardFaceValue: 150,
    cardCode: "ORD-20260318-002",
    cardNumber: "5412753498761234",
    orderReceivingTime: "18/03/2026 · 09:15 AM",
    orderFaceValue: 150,
    orderUnitPrice: 620,
    orderAmount: 93000,
    nairaRate: 289,
    settlementCoin: "USD",
    settleFaceValue: 150,
    settleRate: 620,
    settlementAmount: 93000,
    buyerNickname: "Zhang Wei",
    cardStatus: "Pending",
    checked: "No",
    createTime: "18/03/2026 · 09:15 AM",
  },
  "ORD-20260318-003": {
    cardFormat: "Physical",
    agent: "Mike Agent",
    timeline: [
      { event: "Order created", time: "18/03/2026 · 08:45 AM" },
      { event: "Cards verified", time: "18/03/2026 · 08:50 AM" },
      { event: "Settled", time: "18/03/2026 · 09:00 AM" },
    ],
    creationTime: "18/03/2026 · 08:45 AM",
    cardFaceValue: 200,
    cardCode: "ORD-20260318-003",
    cardNumber: "3782822463100051",
    orderReceivingTime: "18/03/2026 · 08:45 AM",
    orderFaceValue: 200,
    orderUnitPrice: 600,
    orderAmount: 120000,
    nairaRate: 289,
    settlementCoin: "USD",
    settleFaceValue: 200,
    settleRate: 600,
    settlementAmount: 120000,
    buyerNickname: "Wang Fang",
    cardStatus: "Invalid",
    checked: "No",
    createTime: "18/03/2026 · 08:45 AM",
  },
};

function CopyableValue({ value }: { value: string }) {
  const handleCopy = () => {
    navigator.clipboard.writeText(value);
  };
  return (
    <span className="inline-flex items-center gap-1 font-medium">
      {value}
      <button onClick={handleCopy} className="text-muted-foreground hover:text-primary transition-colors">
        <Copy className="w-3 h-3" />
      </button>
    </span>
  );
}

export default function AdminOrders() {
  const independentOrders = useIndependentOrders();
  const [viewParams, setViewParams] = useSearchParams();
  const [createdOrders] = useState(() => {
    try {
      const stored: (CompletedOrder & { customer?: string })[] = JSON.parse(sessionStorage.getItem("cardchat_completed_orders") ?? "[]");
      return stored.map((order) => ({ id: order.orderId, customer: order.customer ?? "", cardType: order.cards.map((card) => card.cardType).join(", "), amount: order.totalFaceValue, nairaRate: 289, unitPrice: order.cr2 ?? 0, status: order.status as string, source: "in-app" as const, transferStatus: "not_transferred" as const, created: order.timestamp }));
    } catch { return []; }
  });
  const sellOrders = useSellOrders();
  const now = useNow();
  const selfService = selfServiceOrders(sellOrders.orders);
  const orders = [...selfService.map((order) => adminSellOrderRow(order, now, systemNairaRate)), ...[...createdOrders, ...workflowOrders].map((order) => ({ ...order, status: resolveProcessingEntry(order.id, order.status, independentOrders.state, "buyerComplete" in order && order.buyerComplete === true).status }))];
  const orderScroll = useHorizontalDragScroll();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [shownCardNumbers, setShownCardNumbers] = useState<Set<string>>(new Set());

  const toggleCardNumber = (id: string) =>
    setShownCardNumbers((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const maskCard = (n: string) =>
    n.length <= 4 ? "•".repeat(n.length) : `${"•".repeat(Math.max(0, n.length - 4))}${n.slice(-4)}`;
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [cardTypeFilter, setCardTypeFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  const uniqueCardTypes = Array.from(new Set(orders.map((o) => o.cardType)));

  const filtered = orders.filter((o) => {
    const matchesSearch =
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    const matchesType = cardTypeFilter === "all" || o.cardType === cardTypeFilter;
    return matchesSearch && matchesStatus && matchesType && orderMatchesSource(o.source, sourceFilter);
  });

  const handleExportCSV = () => {
    const headers = [
      "Alias",
      "Card Type",
      "Source",
      "Transfer Status",
      "Points price",
      "Card Rate (CNY)",
      "Points rate",
      "Amount",
      "Total Release",
      "Status",
      "Created",
    ];
    const rows = filtered.map((o) => {
      const cardRateCny = o.nairaRate ? Number(o.unitPrice) / Number(o.nairaRate) : 0;
      const totalRelease = Number(o.nairaRate || 0) * cardRateCny * Number(o.amount || 0);
      return [
        o.customer,
        o.cardType,
        o.source || "in-app",
        o.transferStatus || "not_transferred",
        `¥${o.unitPrice}`,
        cardRateCny ? cardRateCny.toFixed(4) : "—",
        `Pts ${o.nairaRate}`,
        `$${o.amount}`,
        `Pts ${totalRelease.toFixed(2)}`,
        o.status,
        formatDateTime(o.created),
      ];
    });
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const processingView = viewParams.get("view") === "processing";
  const sectionTabs = (
    <div role="tablist" aria-label="Orders sections" className="mb-4 flex gap-1 overflow-x-auto border-b pb-2">
      {[{ id: null, label: "Orders" }, { id: "processing", label: "Processing Times" }].map((t) => {
        const active = processingView === (t.id === "processing");
        return (
          <button key={t.label} type="button" role="tab" aria-selected={active} onClick={() => setViewParams(t.id ? { view: t.id } : {})}
            className={cn("h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors", active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>{t.label}</button>
        );
      })}
    </div>
  );
  if (processingView) {
    return (
      <AdminLayout>
        <div className="p-6">
          <div className="mb-6">
            <h1 className="font-heading text-xl font-bold">Orders</h1>
            <p className="text-sm text-muted-foreground">Order processing times and delay compensation</p>
          </div>
          {sectionTabs}
          <ProcessingTimes />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading text-xl font-bold">Orders</h1>
            <p className="text-sm text-muted-foreground">All orders across agents</p>
          </div>
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
            <Download className="w-3.5 h-3.5" /> Export CSV
          </Button>
        </div>
        {sectionTabs}

        <div className="flex items-center gap-3 mb-4 flex-wrap">
          <div className="relative max-w-sm flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by order ID, customer..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending_sale">Pending Sale</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_trade">In Trade</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="order_cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={cardTypeFilter} onValueChange={setCardTypeFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Card type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All card types</SelectItem>
              {uniqueCardTypes.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sourceFilter} onValueChange={setSourceFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All sources</SelectItem>
              <SelectItem value="in-app">In-App</SelectItem>
              <SelectItem value="whatsapp">WhatsApp</SelectItem>
              <SelectItem value="self-service">Self-service</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <DateTimePicker value={dateFrom} onChange={setDateFrom} placeholder="From date & time" />
            <span>to</span>
            <DateTimePicker value={dateTo} onChange={setDateTo} placeholder="To date & time" />
          </div>
          <Button size="sm" className="gap-1.5 bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => {}}>
            <Search className="w-3.5 h-3.5" /> Search
          </Button>
        </div>

        <div {...orderScroll} aria-label="Orders list" className={`bg-card border rounded-xl overflow-x-auto overscroll-x-contain ${orderScroll.className}`}>
          <table className="w-full min-w-[1400px]">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="w-8 px-2"></th>
                <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">Alias</th>
                <th className="text-left text-xs font-semibold text-muted-foreground px-4 py-3">Order ID</th>
                <th className="text-center text-xs font-semibold text-muted-foreground px-4 py-3">Source</th>
                <th className="text-center text-xs font-semibold text-muted-foreground px-4 py-3">Transfer</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Points price</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Card Rate (CNY)</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Points rate</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Amount</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Total Release</th>
                <th className="text-center text-xs font-semibold text-muted-foreground px-4 py-3">Status</th>
                <th className="text-right text-xs font-semibold text-muted-foreground px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const isExpanded = expandedId === o.id;
                const details = mockOrderDetails[o.id];
                const sellOrder = o.source === "self-service" ? selfService.find((order) => order.id === o.id) : undefined;
                return (
                  <>
                    <tr
                      key={o.id}
                      onClick={() => setExpandedId(isExpanded ? null : o.id)}
                      className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      <td className="px-2 text-center">
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-muted-foreground mx-auto" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground mx-auto" />
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">{o.customer}</td>
                      <td className="px-4 py-3 text-sm text-muted-foreground">
                        <div>{o.cardType}</div>
                        <div className="text-[10px] text-muted-foreground">{o.id}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`status-badge ${sourceConfig[o.source || "in-app"]?.className || ""}`}>
                          {sourceConfig[o.source || "in-app"]?.label || o.source || "In-App"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`status-badge ${transferStatusConfig[o.transferStatus || "not_transferred"]?.className || ""}`}
                        >
                          {transferStatusConfig[o.transferStatus || "not_transferred"]?.label ||
                            o.transferStatus?.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        <span className="inline-flex items-center gap-0.5 justify-end">
                          <Coins className="w-3 h-3" />
                          {o.unitPrice}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        {o.nairaRate ? (Number(o.unitPrice) / Number(o.nairaRate)).toFixed(4) : "—"}
                      </td>
                      <td className="px-4 py-3 text-sm text-right">
                        <span className="inline-flex items-center gap-0.5 justify-end">
                          <Coins className="w-3 h-3" />
                          {o.nairaRate}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-right">${o.amount}</td>
                      <td className="px-4 py-3 text-sm text-right">
                        {o.nairaRate ? (
                          <span className="inline-flex items-center gap-0.5 justify-end font-semibold">
                            <Coins className="w-3 h-3" />
                            {(
                              Number(o.nairaRate) *
                              (Number(o.unitPrice) / Number(o.nairaRate)) *
                              Number(o.amount)
                            ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {sellOrder ? <SelfServiceStatusBadge order={sellOrder} now={now} /> : (
                          <span className={`status-badge ${statusColors[o.status] || ""}`}>
                            {o.status.replace("_", " ")}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-right text-muted-foreground">{formatDateTime(o.created)}</td>
                    </tr>
                    {isExpanded && sellOrder && (
                      <tr key={`${o.id}-self-service`}>
                        <td colSpan={12} className="px-6 py-5 bg-muted/20">
                          <div className="max-w-4xl">
                            <h3 className="mb-4 text-sm font-bold">Order Details</h3>
                            <SelfServiceOrderDetails order={sellOrder} now={now} onSimulate={sellOrders.simulate} />
                          </div>
                        </td>
                      </tr>
                    )}
                    {isExpanded && details && (
                      <tr key={`${o.id}-detail`}>
                        <td colSpan={12} className="px-6 py-5 bg-muted/20">
                          <div className="animate-slide-up space-y-5">
                            {/* Order Details Title */}
                            <h3 className="text-sm font-bold">Order Details</h3>

                            {/* Two-column grid */}
                            <div className="grid grid-cols-2 gap-8">
                              {/* Product Information */}
                              <div className="space-y-3">
                                <p className="text-sm font-semibold text-center">Product Information</p>
                                <div className="space-y-2.5">
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Creation time</span>
                                    <span className="font-medium">{formatDateTime(details.creationTime)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Card type</span>
                                    <span className="font-medium">{o.cardType}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Card face value</span>
                                    <span className="font-medium">{details.cardFaceValue}</span>
                                  </div>
                                  <div className="flex justify-between text-sm items-center">
                                    <span className="text-muted-foreground">Card number</span>
                                    <span className="inline-flex items-center gap-1.5 font-medium font-mono">
                                      {shownCardNumbers.has(o.id) ? details.cardNumber : maskCard(details.cardNumber)}
                                      <button
                                        onClick={() => toggleCardNumber(o.id)}
                                        className="text-muted-foreground hover:text-primary transition-colors"
                                        aria-label={shownCardNumbers.has(o.id) ? "Hide card code" : "Show card code"}
                                      >
                                        {shownCardNumbers.has(o.id) ? (
                                          <EyeOff className="w-3 h-3" />
                                        ) : (
                                          <Eye className="w-3 h-3" />
                                        )}
                                      </button>
                                      <button
                                        onClick={() => navigator.clipboard.writeText(details.cardNumber)}
                                        className="text-muted-foreground hover:text-primary transition-colors"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-sm items-start">
                                    <span className="text-muted-foreground pt-1">Card image</span>
                                    <div className="w-16 h-12 bg-muted rounded border flex items-center justify-center">
                                      <CreditCard className="w-5 h-5 text-muted-foreground" />
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Order Information */}
                              <div className="space-y-3">
                                <p className="text-sm font-semibold text-center">Order Information</p>
                                <div className="space-y-2.5">
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Order receiving time</span>
                                    <span className="font-medium">{formatDateTime(details.orderReceivingTime)}</span>
                                  </div>
                                  <div className="flex justify-between text-sm items-center">
                                    <span className="text-muted-foreground">Order id</span>
                                    <CopyableValue value={o.id} />
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Order face value</span>
                                    <span className="font-medium">{details.orderFaceValue}</span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Order unit price</span>
                                    <span className="font-medium">
                                      {(o.nairaRate
                                        ? Number(o.unitPrice) / Number(o.nairaRate)
                                        : details.orderUnitPrice
                                      ).toLocaleString(undefined, { maximumFractionDigits: 4 })}
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Order amount</span>
                                    <span className="font-medium">
                                      {(
                                        details.orderFaceValue *
                                        (o.nairaRate
                                          ? Number(o.unitPrice) / Number(o.nairaRate)
                                          : details.orderUnitPrice)
                                      ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                    </span>
                                  </div>

                                  {(() => {
                                    const cardRateCny = o.nairaRate
                                      ? Number(o.unitPrice) / Number(o.nairaRate)
                                      : details.orderUnitPrice;
                                    const totalRelease =
                                      Number(details.nairaRate) * cardRateCny * Number(details.orderFaceValue);
                                    return (
                                      <>
                                        <div className="flex justify-between text-sm">
                                          <span className="text-muted-foreground">Card Rate (CNY)</span>
                                          <span className="font-medium">
                                            {cardRateCny.toLocaleString(undefined, { maximumFractionDigits: 4 })}
                                          </span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                          <span className="text-muted-foreground">Settlement coin</span>
                                          <span className="font-medium">{details.settlementCoin}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                          <span className="text-muted-foreground">Settle face value</span>
                                          <span className="font-medium">{details.settleFaceValue}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                          <span className="text-muted-foreground">Settle rate</span>
                                          <span className="font-medium">{details.settleRate}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                          <span className="text-muted-foreground">Settlement amount</span>
                                          <span className="font-medium">
                                            <PointsAmount value={details.settleRate * details.settleFaceValue} />
                                          </span>
                                        </div>
                                        <div className="flex justify-between text-sm border-t pt-2 mt-1">
                                          <span className="text-muted-foreground font-medium">Total Release</span>
                                          <span className="font-bold inline-flex items-center gap-0.5">
                                            <Coins className="w-3 h-3" />
                                            {totalRelease.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                          </span>
                                        </div>
                                        <p className="text-[9px] text-muted-foreground text-right">
                                          Points Rate × Card Rate (CNY) × Card Amount
                                        </p>
                                      </>
                                    );
                                  })()}
                                </div>
                              </div>
                            </div>

                            {/* Divider */}
                            <div className="border-t" />

                            {/* Buyer Details */}
                            <div className="space-y-3">
                              <p className="text-sm font-bold">Buyer Details</p>
                              <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 max-w-2xl">
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Buyer Nickname</span>
                                  <span className="font-medium">{details.buyerNickname}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Card Status</span>
                                  <span className="font-medium">{details.cardStatus}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Checked</span>
                                  <span className="font-medium">{details.checked}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-muted-foreground">Create Time</span>
                                  <span className="font-medium">{formatDateTime(details.createTime)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr className="border-t bg-muted/50 font-semibold">
                  <td className="px-2" />
                  <td className="px-4 py-3 text-xs" colSpan={8}>
                    Total ({filtered.length} orders)
                  </td>

                  <td className="px-4 py-3 text-sm text-right">
                    <span className="inline-flex items-center gap-0.5 justify-end">
                      <Coins className="w-3 h-3" />
                      {filtered
                        .reduce(
                          (a, o) =>
                            a +
                            (o.nairaRate
                              ? Number(o.nairaRate) * (Number(o.unitPrice) / Number(o.nairaRate)) * Number(o.amount || 0)
                              : 0),
                          0,
                        )
                        .toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
