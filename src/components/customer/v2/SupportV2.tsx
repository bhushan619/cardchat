import { ArrowLeft, BadgeCheck, Lock, Send, ShieldCheck } from "lucide-react";
import { formatDateTime } from "@/lib/dateTime";
import { cn } from "@/lib/utils";
import { v2Page } from "./V2Kit";

export interface GuestMessage { id: number | string; from: "support" | "customer"; text: string; time: string }

const QUICK_REPLIES = ["I didn't get the code", "My account is locked", "I used Apple / Google", "Something else"];

/** CardChat 2.0 signed-out support chat. */
export function GuestChatV2({ email, messages, draft, setDraft, onSend, onBack }: {
  email?: string; messages: GuestMessage[]; draft: string; setDraft: (value: string) => void;
  onSend: (text?: string) => void; onBack: () => void;
}) {
  const asked = messages.some((m) => m.from === "customer");
  return (
    <div className={v2Page}>
      <header className="shrink-0 border-b bg-card">
        <div className="flex items-center gap-3 px-4 py-3">
          <button type="button" aria-label="Return to sign in" onClick={onBack} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-[14px] font-bold">
            C<span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-card bg-success" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-[16px] font-semibold leading-6">CardChat Support <BadgeCheck className="h-4 w-4 text-primary" /></p>
            <p className="text-[11px] font-medium text-primary">Online · Official support</p>
          </div>
        </div>
        <p className="flex items-center gap-2.5 bg-sky-500/10 px-4 py-2.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
          <Lock className="h-4 w-4 shrink-0" /> <span className="truncate">Signed out · Account help{email ? ` for ${email}` : ""}</span>
        </p>
      </header>

      <main className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <ShieldCheck className="h-3 w-3" /> Secure chat started · Account recovery
        </p>
        {messages.map((m) => (
          <div key={m.id} className={cn("flex", m.from === "customer" ? "justify-end" : "justify-start")}>
            <div className={cn(
              "max-w-[78%] rounded-[20px] px-4 py-3 text-[14px] leading-5",
              m.from === "customer" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary",
            )}>
              <p>{m.text}</p>
              <p className={cn("mt-1 text-[11px]", m.from === "customer" ? "text-primary-foreground/70" : "text-muted-foreground")}>{formatDateTime(m.time)}</p>
            </div>
          </div>
        ))}
        {!asked && (
          <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Quick replies">
            {QUICK_REPLIES.map((reply) => (
              <button key={reply} type="button" onClick={() => onSend(reply)} className="h-9 rounded-full border border-primary/40 bg-card px-3 text-[14px] font-bold text-primary">
                {reply}
              </button>
            ))}
          </div>
        )}
      </main>

      <p className="flex shrink-0 items-center gap-2.5 bg-secondary px-4 py-2.5 text-[11px] font-medium text-muted-foreground">
        <ShieldCheck className="h-4 w-4 shrink-0" /> We'll never ask for your password or PIN in chat.
      </p>
      <form className="flex shrink-0 items-center gap-2 border-t bg-card px-4 py-2.5" onSubmit={(e) => { e.preventDefault(); onSend(); }}>
        <input
          aria-label="Message" placeholder="Describe the problem…" value={draft} onChange={(e) => setDraft(e.target.value)}
          className="h-11 min-w-0 flex-1 rounded-full bg-secondary px-4 text-[14px] outline-none placeholder:text-muted-foreground"
        />
        <button type="submit" aria-label="Send message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Send className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
