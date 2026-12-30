import { useId } from "react";
import { ChevronRight, Info, MessageCircle, User, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { homeAgents } from "@/components/customer/home/HomeSheets";
import { cn } from "@/lib/utils";

export default function CardUnavailable({ card, className, onAgent }: { card: string; className?: string; onAgent: (agent: string) => void }) {
  const titleId = useId();
  return (
    <section className={cn("mt-6", className)} aria-labelledby={titleId}>
      <div role="status" className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center">
        <Info className="mx-auto h-8 w-8 text-primary" />
        <h2 id={titleId} className="mt-3 font-heading text-xl font-bold">Sorry, {card} is unavailable</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">There is no currency available for this card right now. Please contact one of our agents for help.</p>
      </div>
      <h3 className="mb-3 mt-5 text-sm font-semibold">Contact an agent</h3>
      <div className="space-y-2">
        {homeAgents.map((agent) => (
          <button key={agent.name} type="button" disabled={!agent.online} aria-label={agent.online ? `Chat with ${agent.name}` : `${agent.name} offline`} onClick={() => onAgent(agent.name)} className="flex w-full items-center gap-3 rounded-xl border bg-secondary p-3 text-left transition-colors enabled:hover:border-primary/40 enabled:hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <User className="h-5 w-5" />
              <span className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card", agent.online ? "bg-success" : "bg-muted-foreground")} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{agent.name}</span>
              <span className="block text-xs text-muted-foreground">{agent.reply}</span>
            </span>
            <span className={cn("text-xs font-medium", agent.online ? "text-primary" : "text-muted-foreground")}>{agent.online ? "Online" : "Offline"}</span>
            {agent.online && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
          </button>
        ))}
      </div>
    </section>
  );
}

export function CardUnavailablePrompt({ card, onContact, className }: { card: string; onContact: () => void; className?: string }) {
  return (
    <section className={cn("mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-5 text-center", className)} aria-label={`${card} unavailable`}>
      <Info className="mx-auto h-7 w-7 text-primary" />
      <h2 className="mt-3 font-heading text-lg font-bold">{card} has no currency</h2>
      <p className="mt-2 text-sm text-muted-foreground">Contact an agent for help with this card.</p>
      <button type="button" onClick={onContact} className="mx-auto mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground">
        <MessageCircle className="h-4 w-4" />View agents
      </button>
    </section>
  );
}

export function CardUnavailableSheet({ card, onClose, onChat }: { card: string; onClose: () => void; onChat: (agent: string) => void }) {
  return <AgentHelpSheet title={`Sorry, ${card} is unavailable`} text="There is no currency available for this card right now. Please contact one of our agents for help." closeLabel="Close unavailable card" onClose={onClose} onChat={onChat} />;
}

/** Bottom sheet that explains a problem and lists the agents the customer can message. */
export function AgentHelpSheet({ title, text, closeLabel, onClose, onChat }: { title: string; text: string; closeLabel: string; onClose: () => void; onChat: (agent: string) => void }) {
  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent hideClose className="v2-home-sheet flex !max-h-[85dvh] flex-col gap-3">
        <div className="mx-auto -mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/40" />
        <div className="flex items-start justify-between gap-3">
          <DialogTitle className="text-xl">{title}</DialogTitle>
          <button type="button" aria-label={closeLabel} onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted"><X className="h-4 w-4" /></button>
        </div>
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-center">
          <Info className="mx-auto h-7 w-7 text-primary" />
          <DialogDescription className="mt-2 text-sm leading-relaxed">{text}</DialogDescription>
        </div>
        <h3 className="mt-1 text-sm font-semibold">Contact an agent</h3>
        <div className="min-h-0 space-y-2 overflow-y-auto" aria-label="Available agents">
          {homeAgents.map(agent => (
            <button key={agent.name} type="button" disabled={!agent.online} aria-label={agent.online ? `Chat with ${agent.name}` : `${agent.name} offline`} onClick={() => onChat(agent.name)} className="flex w-full items-center gap-3 rounded-xl border bg-secondary p-3 text-left transition-colors enabled:hover:border-primary/40 enabled:hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50">
              <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <User className="h-5 w-5" />
                <span className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card", agent.online ? "bg-success" : "bg-muted-foreground")} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{agent.name}</span>
                <span className="block text-xs text-muted-foreground">{agent.reply}</span>
              </span>
              <span className={cn("text-xs font-medium", agent.online ? "text-primary" : "text-muted-foreground")}>{agent.online ? "Online" : "Offline"}</span>
              {agent.online && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
