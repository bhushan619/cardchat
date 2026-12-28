import { useState } from "react";
import { CheckCircle2, Loader2, Lock, MinusCircle, PlusCircle, Wallet } from "lucide-react";
import { toast } from "sonner";
import PointsAmount from "@/components/admin/PointsAmount";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { readLocalValue } from "@/lib/browserStorage";
import { makePointsAdjustment, validatePointsAdjustment, type PointsAdjustmentRecord } from "@/lib/pointsAdjustments";
import { verifyPin } from "@/lib/securePin";

export type PointsAdjustmentOrder = {
  id: string;
  customer: string;
  cardType: string;
  amount: number;
  unitPrice: number;
  status: string;
};

export default function PointsAdjustmentDialog({
  open,
  onOpenChange,
  alias,
  availableBalance,
  orders,
  adjustments,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  alias: string | null;
  availableBalance: number;
  orders: PointsAdjustmentOrder[];
  adjustments: PointsAdjustmentRecord[];
  onSaved: (record: PointsAdjustmentRecord) => void;
}) {
  const { role } = useAdminRole();
  const [adjustmentType, setAdjustmentType] = useState<"addition" | "deduction">("addition");
  const [adjustmentAmount, setAdjustmentAmount] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjustmentOrderId, setAdjustmentOrderId] = useState("none");
  const [pinStep, setPinStep] = useState(false);
  const [pin, setPin] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [pinError, setPinError] = useState("");
  const [authorizing, setAuthorizing] = useState(false);

  const customerAdjustments = alias ? adjustments.filter((record) => record.customerAlias === alias) : [];
  const relatedOrder = orders.find((order) => order.id === adjustmentOrderId);

  const reset = () => {
    setAdjustmentType("addition");
    setAdjustmentAmount("");
    setAdjustmentReason("");
    setAdjustmentOrderId("none");
    setPinStep(false);
    setPin("");
    setFormError(null);
    setPinError("");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) reset();
    onOpenChange(nextOpen);
  };

  const makeDraft = () => ({
    alias: alias ?? "",
    type: adjustmentType,
    amount: Number(adjustmentAmount),
    reason: adjustmentReason,
    orderId: adjustmentOrderId === "none" ? null : adjustmentOrderId,
  });

  const handleReview = () => {
    const error = validatePointsAdjustment(makeDraft());
    setFormError(error);
    if (error) return;
    if (!readLocalValue(`adminPin_${role}`)) {
      setFormError("Create a 6-digit Transaction PIN in My Profile before adjusting points.");
      return;
    }
    setPin("");
    setPinError("");
    setPinStep(true);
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
      const error = validatePointsAdjustment(draft);
      if (error) {
        setFormError(error);
        setPinStep(false);
        return;
      }
      const roleNames: Record<string, string> = { super_admin: "Admin One", team_lead: "Sarah Lead" };
      const record = makePointsAdjustment(draft, roleNames[role] || role);
      onSaved(record);
      toast.success(`${adjustmentType === "addition" ? "Added" : "Deducted"} ${record.amount.toLocaleString()} points ${adjustmentType === "addition" ? "to" : "from"} ${record.customerAlias}`);
      handleOpenChange(false);
    } finally {
      setAuthorizing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-sm overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <Wallet className="h-5 w-5 text-accent" /> Points Adjustment
          </DialogTitle>
          <DialogDescription>
            {adjustmentType === "addition" ? "Add" : "Deduct"} points {adjustmentType === "addition" ? "to" : "from"} <strong>{alias ?? "—"}</strong>&apos;s available balance.
          </DialogDescription>
        </DialogHeader>

        {alias && (
          <div className="rounded-xl border border-accent/20 bg-accent/10 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Available for transfer</p>
            <p className="mt-1 font-heading text-xl font-bold text-accent"><PointsAmount value={availableBalance} /></p>
          </div>
        )}

        {!pinStep ? (
          <>
            <div className="space-y-3">
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={adjustmentType === "addition" ? "default" : "outline"}
                  className={`h-8 flex-1 gap-1 text-xs ${adjustmentType === "addition" ? "bg-success text-success-foreground hover:bg-success/90" : ""}`}
                  onClick={() => { setAdjustmentType("addition"); setFormError(null); }}
                >
                  <PlusCircle className="h-3.5 w-3.5" /> Addition
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={adjustmentType === "deduction" ? "default" : "outline"}
                  className={`h-8 flex-1 gap-1 text-xs ${adjustmentType === "deduction" ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}`}
                  onClick={() => { setAdjustmentType("deduction"); setFormError(null); }}
                >
                  <MinusCircle className="h-3.5 w-3.5" /> Deduction
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="points-adjustment-amount">Amount (points)</Label>
                <Input
                  id="points-adjustment-amount"
                  aria-label="Adjustment amount"
                  type="number"
                  min="1"
                  placeholder="Enter amount..."
                  value={adjustmentAmount}
                  onChange={(event) => { setAdjustmentAmount(event.target.value); setFormError(null); }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="points-adjustment-reason">Reason</Label>
                <Input
                  id="points-adjustment-reason"
                  aria-label="Adjustment reason"
                  placeholder="e.g. Refund for bad card, Bonus credit..."
                  value={adjustmentReason}
                  onChange={(event) => { setAdjustmentReason(event.target.value); setFormError(null); }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="points-adjustment-order">Related Order (optional)</Label>
                <Select value={adjustmentOrderId} onValueChange={setAdjustmentOrderId}>
                  <SelectTrigger id="points-adjustment-order" aria-label="Related order" className="h-9 text-sm">
                    <SelectValue placeholder="Select an order..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No related order</SelectItem>
                    {orders.map((order) => (
                      <SelectItem key={order.id} value={order.id}>
                        {order.id} — {order.cardType} · ${order.amount}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {relatedOrder && (
                  <div className="space-y-1 rounded-lg border bg-muted/50 p-2.5 text-[10px]">
                    <div className="flex justify-between"><span className="text-muted-foreground">Card Type</span><span className="font-medium">{relatedOrder.cardType}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">${relatedOrder.amount}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Points price</span><span className="font-medium"><PointsAmount value={relatedOrder.unitPrice} /></span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Status</span><span className={`font-medium capitalize ${relatedOrder.status === "success" ? "text-success" : relatedOrder.status === "order_cancelled" ? "text-destructive" : "text-warning"}`}>{relatedOrder.status.replace("_", " ")}</span></div>
                  </div>
                )}
              </div>

              {customerAdjustments.length > 0 && (
                <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg border p-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Recent Adjustments</p>
                  {customerAdjustments.slice(0, 5).map((record) => (
                    <div key={record.id} className="flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {record.type === "addition" ? <PlusCircle className="h-3 w-3 shrink-0 text-success" /> : <MinusCircle className="h-3 w-3 shrink-0 text-destructive" />}
                        <span className="truncate text-muted-foreground">{record.reason}</span>
                      </div>
                      <span className={`shrink-0 font-medium ${record.type === "addition" ? "text-success" : "text-destructive"}`}>
                        {record.type === "addition" ? "+" : "-"}<PointsAmount value={record.amount} />
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {formError && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{formError}</p>}
            <DialogFooter className="gap-2 sm:space-x-0">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Cancel</Button>
              <Button
                type="button"
                disabled={!alias || !adjustmentAmount || Number(adjustmentAmount) <= 0 || !adjustmentReason.trim()}
                onClick={handleReview}
              >
                Confirm {adjustmentType === "addition" ? "Addition" : "Deduction"}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="space-y-3 rounded-lg bg-muted/50 p-4 text-center">
              <Lock className="mx-auto h-8 w-8 text-accent" />
              <p className="text-sm font-medium">Enter Transaction PIN</p>
              <p className="text-xs text-muted-foreground">Enter your 6-digit PIN to authorize this {adjustmentType}.</p>
              <Label htmlFor="points-adjustment-pin" className="sr-only">Adjustment Transaction PIN</Label>
              <InputOTP
                id="points-adjustment-pin"
                aria-label="Adjustment Transaction PIN"
                maxLength={6}
                pattern="^[0-9]*$"
                inputMode="numeric"
                value={pin}
                onChange={(value) => { setPin(value.replace(/\D/g, "").slice(0, 6)); setPinError(""); }}
                containerClassName="justify-center"
              >
                <InputOTPGroup className="gap-2">
                  {Array.from({ length: 6 }, (_, index) => <InputOTPSlot key={index} index={index} className="h-11 w-10 rounded-md border bg-background first:rounded-md last:rounded-md" />)}
                </InputOTPGroup>
              </InputOTP>
              {pinError && <p role="alert" className="text-xs text-destructive">{pinError}</p>}
            </div>
            <DialogFooter className="gap-2 sm:space-x-0">
              <Button type="button" variant="outline" onClick={() => { setPinStep(false); setPin(""); setPinError(""); }}>Back</Button>
              <Button type="button" disabled={pin.length !== 6 || authorizing} onClick={handleAuthorize}>
                {authorizing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />} Authorize
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
