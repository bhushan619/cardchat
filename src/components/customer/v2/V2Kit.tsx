import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { ArrowLeft, Delete } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared pieces of the CardChat 2.0 screens: page shell, top bar, chips, avatars, fields and the PIN keypad. */
export const v2Page = "relative mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden border-x bg-background";
export const v2Primary =
  "flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[16px] font-bold text-primary-foreground transition-opacity disabled:opacity-45";
export const v2Ghost =
  "flex h-14 w-full shrink-0 items-center justify-center gap-2 rounded-full px-6 text-[16px] font-bold text-primary hover:bg-primary/10";
export const v2RoundButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-card hover:bg-secondary";

export function V2TopBar({ title, onBack, right, backLabel = "Back" }: {
  title?: string; onBack?: () => void; right?: ReactNode; backLabel?: string;
}) {
  return (
    <header className="flex shrink-0 items-center gap-3 px-5 pb-2 pt-4">
      {onBack && (
        <button type="button" aria-label={backLabel} onClick={onBack} className={v2RoundButton}>
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {title && <h1 className="truncate text-[20px] font-bold leading-7 tracking-tight">{title}</h1>}
      </div>
      {right}
    </header>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button" aria-pressed={active} onClick={onClick}
      className={cn(
        "h-9 shrink-0 whitespace-nowrap rounded-full border px-4 text-[14px] transition-colors",
        active ? "border-foreground bg-foreground text-background" : "bg-card hover:bg-secondary",
      )}
    >
      {children}
    </button>
  );
}

const DOT: Record<string, string> = { online: "bg-success", busy: "bg-warning", saturated: "bg-muted-foreground" };

export function Avatar({ name, size = 40, status, dimmed }: { name: string; size?: number; status?: string; dimmed?: boolean }) {
  const initials = name.replace(/^Agent\s+/i, "").split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  return (
    <span className={cn("relative inline-flex shrink-0", dimmed && "opacity-50")} style={{ width: size, height: size }}>
      <span
        className="flex h-full w-full items-center justify-center rounded-full bg-secondary font-bold"
        style={{ fontSize: Math.round(size * 0.36) }} aria-hidden="true"
      >
        {initials}
      </span>
      {status && (
        <span
          className={cn("absolute bottom-0 right-0 rounded-full border-2 border-card", DOT[status] ?? "bg-muted-foreground")}
          style={{ width: Math.max(10, size * 0.26), height: Math.max(10, size * 0.26) }}
        />
      )}
    </span>
  );
}

export function Field({ label, id, helper, error, trailing, className, ...input }: {
  label: string; id: string; helper?: string; error?: string; trailing?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-bold text-muted-foreground">{label}</label>
      <div className={cn(
        "flex h-[52px] items-center gap-2 rounded-2xl border bg-card px-3.5 focus-within:border-primary",
        error && "border-destructive",
      )}>
        <input
          id={id} aria-invalid={!!error} aria-describedby={helper || error ? `${id}-note` : undefined}
          className={cn("h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground", className)}
          {...input}
        />
        {trailing}
      </div>
      {(error || helper) && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={cn("mt-1.5 pl-1 text-[12px]", error ? "text-destructive" : "text-muted-foreground")}>
          {error || helper}
        </p>
      )}
    </div>
  );
}

export function StepBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center rounded-xl bg-primary/10 px-3 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">
      {children}
    </span>
  );
}

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-primary/10 px-4 py-3.5">
      <p className="text-[14px] font-semibold text-primary">{title}</p>
      <p className="mt-1 text-[12px] leading-4 text-muted-foreground">{children}</p>
    </div>
  );
}

export function PinDots({ length, filled, error }: { length: number; filled: number; error?: boolean }) {
  return (
    <div role="img" aria-label={`${filled} of ${length} digits entered`} className="flex justify-center gap-5">
      {Array.from({ length }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-4 w-4 rounded-full border-2",
            i < filled ? (error ? "border-destructive bg-destructive" : "border-primary bg-primary") : "border-muted-foreground/40",
          )}
        />
      ))}
    </div>
  );
}

const KEYS = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"], ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"]];
const key = "flex h-14 flex-col items-center justify-center rounded-2xl bg-secondary text-[24px] font-bold leading-7 active:bg-primary/15";

export function Keypad({ onDigit, onDelete }: { onDigit: (digit: string) => void; onDelete: () => void }) {
  return (
    <div className="grid grid-cols-3 gap-2" role="group" aria-label="PIN keypad">
      {KEYS.map(([digit, letters]) => (
        <button key={digit} type="button" aria-label={digit} onClick={() => onDigit(digit)} className={key}>
          {digit}
          {letters && <span className="text-[10px] font-bold leading-3 text-muted-foreground">{letters}</span>}
        </button>
      ))}
      <span />
      <button type="button" aria-label="0" onClick={() => onDigit("0")} className={key}>0</button>
      <button type="button" aria-label="Delete digit" onClick={onDelete} className="flex h-14 items-center justify-center rounded-2xl hover:bg-secondary">
        <Delete className="h-6 w-6" />
      </button>
    </div>
  );
}

/** Collects a PIN of a fixed length and reports it once the last digit is entered. */
export function usePinEntry(length: number, onComplete: (pin: string) => void) {
  const [pin, setPin] = useState("");
  const add = (digit: string) => {
    if (pin.length >= length) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === length) onComplete(next);
  };
  return { pin, add, remove: () => setPin((p) => p.slice(0, -1)), clear: () => setPin("") };
}
