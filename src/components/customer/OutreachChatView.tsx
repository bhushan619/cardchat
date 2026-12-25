import { useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/dateTime";
import { OUTREACH_ME_ALIAS, addCustomerReply, getOutreachState, saveOutreachState, threadFor, unansweredCount, useOutreachState, type OutreachThread } from "@/lib/newCustomerOutreach";

export const OUTREACH_CHAT_ID = "outreach";
/** Customers know agents as "Agent Mike"; the admin panel lists them as "Mike Agent". */
export const customerAgentName = (agent: string) => agent.replace(/^(.+)\s+Agent$/, "Agent $1");

/** The agent-started conversation as one row of the customer's chat list, or null when no agent has written. */
export function outreachChatRow(thread?: OutreachThread) {
  const last = thread?.messages[thread.messages.length - 1];
  if (!thread || !last) return null;
  return { id: OUTREACH_CHAT_ID, name: customerAgentName(thread.agent), lastMsg: last.text, time: new Date(last.at).toISOString(), unread: unansweredCount(thread), hasOrder: false };
}

export function useOutreachChatRow() {
  return outreachChatRow(threadFor(useOutreachState(), OUTREACH_ME_ALIAS));
}

export default function OutreachChatView({ onBack }: { onBack: () => void }) {
  const thread = threadFor(useOutreachState(), OUTREACH_ME_ALIAS);
  const [draft, setDraft] = useState("");
  const name = thread ? customerAgentName(thread.agent) : "CardChat Support";
  const send = () => {
    if (!draft.trim()) return;
    saveOutreachState(addCustomerReply(getOutreachState(), OUTREACH_ME_ALIAS, draft, Date.now()));
    setDraft("");
  };
  return (
    <div className="relative mx-auto flex h-[100dvh] max-w-md flex-col border-x bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b bg-card px-4 py-3">
        <button type="button" onClick={onBack} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary"><ArrowLeft className="h-5 w-5" /></button>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/10"><span className="text-sm font-bold text-accent">{name[0]}</span></div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="text-[10px] text-accent">CardChat Support</p>
        </div>
      </header>
      <ul aria-label="Messages" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {!thread && <li className="py-10 text-center text-sm text-muted-foreground">No messages yet.</li>}
        {thread?.messages.map((m) => (
          <li key={m.id} className={cn("flex flex-col", m.from === "customer" ? "items-end" : "items-start")}>
            <p className={cn("max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm", m.from === "customer" ? "bg-primary text-primary-foreground" : "bg-muted")}>{m.text}</p>
            <span className="mt-0.5 text-[10px] text-muted-foreground">{formatDateTime(m.at)}</span>
          </li>
        ))}
      </ul>
      {thread && (
        <form className="flex shrink-0 items-center gap-2 border-t bg-card p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <Input aria-label="Message" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder="Type a message" className="h-11" />
          <Button type="submit" size="icon" className="h-11 w-11 shrink-0" disabled={!draft.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
        </form>
      )}
    </div>
  );
}
