import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronRight, type LucideIcon } from "lucide-react";

/** Top bar from the CardChat 2.0 design: round outlined back button and a bold title. */
export function AccountHeader({ title, subtitle, onBack, backTo }: {
  title: string; subtitle?: string; onBack?: () => void; backTo?: string;
}) {
  const back = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border bg-card hover:bg-secondary";
  return (
    <header className="flex shrink-0 items-center gap-3 px-5 pb-3 pt-4">
      {backTo ? (
        <Link to={backTo} aria-label="Back" className={back}><ArrowLeft className="h-5 w-5" /></Link>
      ) : (
        <button type="button" aria-label="Back" onClick={onBack} className={back}><ArrowLeft className="h-5 w-5" /></button>
      )}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-[20px] font-bold leading-7 tracking-tight">{title}</h1>
        {subtitle && <p className="text-[12px] leading-4 text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-[10px] font-bold uppercase leading-3 tracking-[0.08em] text-muted-foreground">{children}</h2>
      {right && <span className="text-[11px] font-medium text-muted-foreground">{right}</span>}
    </div>
  );
}

export function Group({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-[20px] border bg-card [&>*+*]:border-t">{children}</div>;
}

export function Row({ icon: Icon, title, subtitle, value, onClick, to, right, danger }: {
  icon: LucideIcon; title: string; subtitle?: string; value?: string;
  onClick?: () => void; to?: string; right?: ReactNode; danger?: boolean;
}) {
  const body = (
    <>
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${danger ? "bg-destructive/10 text-destructive" : "bg-secondary"}`}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[16px] font-semibold leading-6 ${danger ? "text-destructive" : ""}`}>{title}</span>
        {subtitle && <span className="block text-[12px] leading-4 text-muted-foreground">{subtitle}</span>}
      </span>
      {value && <span className="shrink-0 text-[14px] text-muted-foreground">{value}</span>}
      {right ?? ((onClick || to) && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />)}
    </>
  );
  const cls = "flex w-full items-center gap-3 px-4 py-3 text-left";
  if (to) return <Link to={to} className={`${cls} hover:bg-secondary/60`}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={`${cls} hover:bg-secondary/60`}>{body}</button>;
  return <div className={cls}>{body}</div>;
}

export const accountPrimary =
  "flex h-14 w-full items-center justify-center rounded-full bg-primary text-[16px] font-bold text-primary-foreground disabled:opacity-50";
export const accountSecondary =
  "flex h-14 w-full items-center justify-center rounded-full bg-primary/15 text-[16px] font-bold text-primary";
