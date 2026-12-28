import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowRightLeft, CheckCheck, CheckCircle2, Clock3, Loader2, Lock, Send, ShieldAlert, Wallet } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import CustomerAliasSelector from "@/components/admin/CustomerAliasSelector";
import PointsAmount from "@/components/admin/PointsAmount";
import PointsAdjustmentDialog from "@/components/admin/PointsAdjustmentDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { customerWallets, orders, systemNairaRate } from "@/data/mock";
import { toast } from "sonner";
import { formatDateTime } from "@/lib/dateTime";
import { listBankAccounts, mockVerifyAccount, NIGERIAN_BANKS } from "@/lib/customerBankAccounts";
import { readLocalValue } from "@/lib/browserStorage";
import { verifyPin } from "@/lib/securePin";
import { maskName } from "@/lib/utils";
import { usePaymentChannel } from "@/lib/paymentChannel";
import {
  availableDirectTransferBalance,
  canCreateDirectTransfer,
  directTransferLimits,
  makeDirectTransfer,
  readDirectTransfers,
  successfulOrdersForCustomer,
  validateDirectTransfer,
  writeDirectTransfers,
  type DirectTransfer,
  type DirectTransferDraft,
} from "@/lib/directTransfers";
import {
  pointsAdjustmentDelta,
  readPointsAdjustments,
  writePointsAdjustments,
  type PointsAdjustmentRecord,
} from "@/lib/pointsAdjustments";

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card overflow-hidden">
      <header className="border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export default function AdminDirectTransfers() {
  const { role } = useAdminRole();
  const { label: activeChannelLabel } = usePaymentChannel();
  const [transfers, setTransfers] = useState<DirectTransfer[]>(readDirectTransfers);
  const [adjustments, setAdjustments] = useState<PointsAdjustmentRecord[]>(readPointsAdjustments);
  const [adjustmentOpen, setAdjustmentOpen] = useState(false);
  const [alias, setAlias] = useState<string | null>(null);
  const [selectedAccount, setSelectedAccount] = useState("none");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [amount, setAmount] = useState("");
  const [pointsRate, setPointsRate] = useState(String(systemNairaRate));
  const [orderId, setOrderId] = useState("none");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [authorizing, setAuthorizing] = useState(false);

  useEffect(() => writeDirectTransfers(transfers), [transfers]);
  useEffect(() => writePointsAdjustments(adjustments), [adjustments]);

  const wallet = customerWallets.find((item) => item.alias === alias);
  const adjustedWalletBalance = (wallet?.balance ?? 0) + pointsAdjustmentDelta(adjustments, alias);
  const availableBalance = availableDirectTransferBalance(adjustedWalletBalance, transfers, alias);
  const eligibleOrders = useMemo(() => successfulOrdersForCustomer(orders, alias), [alias]);
  const adjustmentOrders = useMemo(() => (alias ? orders.filter((order) => order.customer === alias) : []), [alias]);
  const savedAccounts = useMemo(() => (alias ? listBankAccounts(alias) : []), [alias]);
  const selectedOrder = eligibleOrders.find((order) => order.id === orderId);
  const totalSent = transfers.reduce((sum, record) => sum + record.amount, 0);

  const resetBankDetails = () => {
    setSelectedAccount("none");
    setBankName("");
    setAccountNumber("");
    setAccountName("");
    setVerified(false);
  };

  const resetForm = () => {
    setAlias(null);
    resetBankDetails();
    setAmount("");
    setPointsRate(String(systemNairaRate));
    setOrderId("none");
    setReason("");
    setFormError(null);
    setAdjustmentOpen(false);
  };

  const handleAliasChange = (nextAlias: string | null) => {
    setAlias(nextAlias);
    setAdjustmentOpen(false);
    resetBankDetails();
    setOrderId("none");
    setAmount("");
    setReason("");
    setFormError(null);
  };

  const handleSavedAccount = (value: string) => {
    setSelectedAccount(value);
    setFormError(null);
    if (value === "none" || value === "manual") {
      resetBankDetails();
      setSelectedAccount(value);
      return;
    }
    const account = savedAccounts.find((item) => item.id === value);
    if (!account) return;
    setBankName(account.bankName);
    setAccountNumber(account.accountNumber);
    setAccountName(account.holderName);
    setVerified(true);
  };

  const handleVerify = async () => {
    if (!bankName || accountNumber.length !== 10) {
      setFormError("Select a bank and enter a 10-digit account number before verifying.");
      return;
    }
    setVerifying(true);
    setFormError(null);
    try {
      const name = await mockVerifyAccount(accountNumber, bankName);
      setAccountName(name);
      setVerified(true);
      toast.success("Bank account verified");
    } finally {
      setVerifying(false);
    }
  };

  const makeDraft = (): DirectTransferDraft => ({
    alias: alias ?? "",
    amount: Number(amount),
    pointsRate: Number(pointsRate),
    bankName,
    accountNumber,
    accountName,
    verified,
    orderId: orderId === "none" ? null : orderId,
    reason,
  });

  const handleReview = (event?: FormEvent) => {
    event?.preventDefault();
    if (!canCreateDirectTransfer(role)) return;
    const error = validateDirectTransfer(makeDraft(), {
      balance: availableBalance,
      eligibleOrderIds: eligibleOrders.map((order) => order.id),
    });
    setFormError(error);
    if (error) return;
    if (!readLocalValue(`adminPin_${role}`)) {
      setFormError("Create a 6-digit Transaction PIN in My Profile before sending money.");
      return;
    }
    setPin("");
    setPinError("");
    setReviewOpen(true);
  };

  const handleAuthorize = async () => {
    if (pin.length !== 6 || authorizing) return;
    setAuthorizing(true);
    setPinError("");
    try {
      const ok = await verifyPin(pin, readLocalValue(`adminPin_${role}`));
      if (!ok) {
        setPinError("Incorrect Transaction PIN. Try again.");
        setPin("");
        return;
      }
      const draft = makeDraft();
      const error = validateDirectTransfer(draft, {
        balance: availableBalance,
        eligibleOrderIds: eligibleOrders.map((order) => order.id),
      });
      if (error) {
        setFormError(error);
        setReviewOpen(false);
        return;
      }
      const record = makeDirectTransfer(draft, activeChannelLabel);
      setTransfers((previous) => [record, ...previous]);
      setReviewOpen(false);
      resetForm();
      toast.success(`Transfer ${record.id} recorded for ${record.alias}`);
    } finally {
      setAuthorizing(false);
    }
  };

  if (role !== "super_admin") {
    return (
      <AdminLayout>
        <div className="p-6">
          <div className="mx-auto max-w-lg rounded-xl border bg-card p-8 text-center">
            <ShieldAlert className="mx-auto h-9 w-9 text-warning" />
            <h1 className="mt-4 font-heading text-xl font-bold">Super Admin access required</h1>
            <p className="mt-2 text-sm text-muted-foreground">Only Super Admins can send money directly to a customer from this page.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-5 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 font-heading text-xl font-bold">
              <ArrowRightLeft className="h-5 w-5 text-accent" /> Send Money to Customer
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Send a prototype bank transfer without opening a chat. Super Admin only.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-md border border-accent/30 bg-accent/10 px-2.5 py-1.5 text-xs font-medium text-accent">
            <Wallet className="h-3.5 w-3.5" /> Active channel: {activeChannelLabel}
          </span>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <form className="space-y-4" onSubmit={handleReview}>
            <Section title="1. Customer" description="Choose the customer whose verified bank account will receive the money.">
              <div className="grid gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_auto_auto] min-[1400px]:items-center">
                <CustomerAliasSelector value={alias} onChange={handleAliasChange} label="Customer" inlineLabel className="min-w-0" />
                <div className="rounded-lg border bg-muted/30 px-3 py-2.5 lg:min-w-[360px]">
                  <div className="flex items-center justify-between gap-5">
                    <div className="min-w-0">
                      <p className="text-[11px] text-muted-foreground">Available for transfer</p>
                      {wallet && <p className="mt-0.5 text-[10px] text-muted-foreground">Wallet balance after recorded direct transfers</p>}
                    </div>
                    <p className="shrink-0 font-heading text-xl font-bold"><PointsAmount value={availableBalance} /></p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={!alias}
                  onClick={() => setAdjustmentOpen(true)}
                  className="h-9 gap-1.5 border-warning/30 text-warning hover:bg-warning/10 hover:text-warning disabled:cursor-not-allowed disabled:opacity-50 min-[1400px]:self-center"
                >
                  <Wallet className="h-3.5 w-3.5" /> Points -/+
                </Button>
              </div>
            </Section>

            <Section title="2. Verified bank account" description="Load a saved beneficiary or verify another account before continuing.">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-saved-account">Saved bank account</Label>
                  <Select value={selectedAccount} onValueChange={handleSavedAccount} disabled={!alias}>
                    <SelectTrigger id="direct-transfer-saved-account" aria-label="Saved bank account">
                      <SelectValue placeholder="Choose a saved account" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Choose a saved account</SelectItem>
                      <SelectItem value="manual">Enter another account</SelectItem>
                      {savedAccounts.map((account) => (
                        <SelectItem key={account.id} value={account.id}>
                          {account.bankName} · {account.accountNumber} · {maskName(account.holderName)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="direct-transfer-bank">Bank name <span className="text-destructive">*</span></Label>
                    <Select
                      value={bankName}
                      onValueChange={(value) => {
                        setBankName(value);
                        setSelectedAccount("manual");
                        setVerified(false);
                        setAccountName("");
                        setFormError(null);
                      }}
                      disabled={!alias}
                    >
                      <SelectTrigger id="direct-transfer-bank" aria-label="Bank name">
                        <SelectValue placeholder="Select bank" />
                      </SelectTrigger>
                      <SelectContent>
                        {NIGERIAN_BANKS.map((bank) => <SelectItem key={bank} value={bank}>{bank}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="direct-transfer-account">Bank account number <span className="text-destructive">*</span></Label>
                    <div className="flex gap-2">
                      <Input
                        id="direct-transfer-account"
                        aria-label="Bank account number"
                        className="font-mono"
                        placeholder="10-digit account number"
                        inputMode="numeric"
                        value={accountNumber}
                        disabled={!alias}
                        onChange={(event) => {
                          setAccountNumber(event.target.value.replace(/\D/g, "").slice(0, 10));
                          setSelectedAccount("manual");
                          setVerified(false);
                          setAccountName("");
                          setFormError(null);
                        }}
                      />
                      <Button type="button" variant="outline" className="shrink-0" disabled={!alias || !bankName || accountNumber.length !== 10 || verifying} onClick={handleVerify}>
                        {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-recipient">Recipient name <span className="text-destructive">*</span></Label>
                  <div className="relative">
                    <Input id="direct-transfer-recipient" aria-label="Recipient name" value={accountName} disabled placeholder="Verify the bank account to fetch the recipient" />
                    {verified && <CheckCheck className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-success" />}
                  </div>
                  {verified && <p className="flex items-center gap-1 text-[11px] font-medium text-success"><CheckCircle2 className="h-3.5 w-3.5" /> Account verified</p>}
                </div>
              </div>
            </Section>

            <Section title="3. Transfer details" description={`${directTransferLimits.min.toLocaleString()}–${directTransferLimits.max.toLocaleString()} points per transfer.`}>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-amount">Transfer amount <span className="text-destructive">*</span></Label>
                  <Input id="direct-transfer-amount" aria-label="Transfer amount" inputMode="decimal" placeholder="0" value={amount} onChange={(event) => { setAmount(event.target.value.replace(/[^\d.]/g, "")); setFormError(null); }} />
                  <p className="text-[11px] text-muted-foreground">Points only · available balance is checked before sending</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-rate">Points rate <span className="text-destructive">*</span></Label>
                  <Input id="direct-transfer-rate" aria-label="Points rate" inputMode="decimal" value={pointsRate} onChange={(event) => { setPointsRate(event.target.value.replace(/[^\d.]/g, "")); setFormError(null); }} />
                  {amount && Number(pointsRate) > 0 && <p className="text-[11px] text-muted-foreground">≈ ${(Number(amount) / Number(pointsRate)).toFixed(2)} USD equivalent</p>}
                </div>
              </div>
            </Section>

            <Section title="4. Order or reason" description="Link a successful order, or leave the order empty and explain why you are sending money.">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-order">Successful order <span className="text-muted-foreground">(optional)</span></Label>
                  <Select
                    value={orderId}
                    onValueChange={(value) => {
                      setOrderId(value);
                      setFormError(null);
                      const order = eligibleOrders.find((item) => item.id === value);
                      if (order) setAmount(String(Math.round(order.amount * order.unitPrice)));
                    }}
                    disabled={!alias}
                  >
                    <SelectTrigger id="direct-transfer-order" aria-label="Link a successful order">
                      <SelectValue placeholder="No order — use a reason" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No order — use a reason</SelectItem>
                      {eligibleOrders.map((order) => (
                        <SelectItem key={order.id} value={order.id}>{order.id} · {order.cardType} · <PointsAmount value={Math.round(order.amount * order.unitPrice)} /></SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {alias && eligibleOrders.length === 0 && <p className="text-[11px] text-muted-foreground">No successful orders for this customer. A reason is required.</p>}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="direct-transfer-reason">Reason {orderId === "none" && <span className="text-destructive">*</span>}</Label>
                  <Textarea id="direct-transfer-reason" aria-label="Transfer reason" rows={3} placeholder={orderId === "none" ? "Required when no order is linked" : "Optional internal reason"} value={reason} onChange={(event) => { setReason(event.target.value); setFormError(null); }} />
                </div>
              </div>
            </Section>

            {formError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">You will review the bank details and enter your Transaction PIN before anything is recorded.</p>
              <Button type="submit" className="shrink-0 bg-accent text-accent-foreground hover:bg-accent/90"><Send className="mr-2 h-4 w-4" /> Review transfer</Button>
            </div>
          </form>

          <aside className="space-y-4">
            <section className="rounded-xl border bg-card p-4">
              <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-accent" /><h2 className="text-sm font-semibold">Direct transfer summary</h2></div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-[11px] text-muted-foreground">Recorded transfers</p><p className="mt-1 font-heading text-2xl font-bold">{transfers.length}</p></div>
                <div className="rounded-lg bg-muted/40 p-3"><p className="text-[11px] text-muted-foreground">Total sent</p><p className="mt-1 font-heading text-lg font-bold"><PointsAmount value={totalSent} /></p></div>
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">Prototype records stay in this browser session. No real bank payment, customer wallet debit or chat message is created.</p>
            </section>
            <section className="rounded-xl border bg-card overflow-hidden">
              <header className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Recent direct transfers</h2></header>
              {transfers.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-muted-foreground">No direct transfers recorded yet.</p>
              ) : (
                <div className="divide-y">
                  {transfers.slice(0, 8).map((record) => (
                    <div key={record.id} className="space-y-1.5 px-4 py-3">
                      <div className="flex items-center justify-between gap-2"><span className="font-mono text-[11px] font-semibold">{record.id}</span><PointsAmount value={record.amount} className="text-sm font-semibold" /></div>
                      <div className="flex items-center justify-between gap-2 text-[11px]"><span className="font-medium">{record.alias}</span><span className="text-success">Successful</span></div>
                      <p className="truncate text-[11px] text-muted-foreground">{record.bankName} · {record.accountNumber} · {maskName(record.accountName)}</p>
                      <p className="truncate text-[10px] text-muted-foreground">{record.orderId ?? record.reason} · {formatDateTime(record.createdAt)}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>

      <PointsAdjustmentDialog
        open={adjustmentOpen && Boolean(alias)}
        onOpenChange={setAdjustmentOpen}
        alias={alias}
        availableBalance={availableBalance}
        orders={adjustmentOrders}
        adjustments={adjustments}
        onSaved={(record) => setAdjustments((previous) => [record, ...previous])}
      />

      <Dialog open={reviewOpen} onOpenChange={(open) => { setReviewOpen(open); if (!open) { setPin(""); setPinError(""); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading"><Lock className="h-5 w-5 text-accent" /> Confirm customer transfer</DialogTitle>
            <DialogDescription>Review the details, then enter your 6-digit Transaction PIN to record this prototype transfer.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-sm">
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Customer</span><span className="font-mono font-semibold">{alias}</span></div>
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Bank</span><span className="text-right font-medium">{bankName} · {accountNumber}</span></div>
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Recipient</span><span className="text-right font-medium">{accountName}</span></div>
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Amount</span><PointsAmount value={Number(amount)} className="font-semibold" /></div>
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Order</span><span className="text-right font-medium">{selectedOrder?.id ?? "None"}</span></div>
            {reason.trim() && <div className="flex justify-between gap-4"><span className="text-muted-foreground">Reason</span><span className="max-w-[240px] text-right font-medium">{reason}</span></div>}
            <div className="flex justify-between gap-4"><span className="text-muted-foreground">Channel</span><span className="font-medium">{activeChannelLabel}</span></div>
          </div>
          <div className="space-y-3">
            <Label htmlFor="direct-transfer-pin" className="block text-center">Transaction PIN</Label>
            <InputOTP id="direct-transfer-pin" aria-label="Transaction PIN" maxLength={6} pattern="^[0-9]*$" inputMode="numeric" value={pin} onChange={(value) => { setPin(value.replace(/\D/g, "").slice(0, 6)); setPinError(""); }} containerClassName="justify-center">
              <InputOTPGroup className="gap-2">
                {Array.from({ length: 6 }, (_, index) => <InputOTPSlot key={index} index={index} className="h-11 w-10 rounded-md border bg-background first:rounded-md last:rounded-md" />)}
              </InputOTPGroup>
            </InputOTP>
            {pinError && <p role="alert" className="text-center text-xs text-destructive">{pinError}</p>}
          </div>
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button type="button" variant="outline" onClick={() => setReviewOpen(false)}>Back</Button>
            <Button type="button" className="bg-accent text-accent-foreground hover:bg-accent/90" disabled={pin.length !== 6 || authorizing} onClick={handleAuthorize}>
              {authorizing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />} Authorize &amp; send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
