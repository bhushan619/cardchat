import { useId } from "react";
import { Info, User } from "lucide-react";
import { homeAgents } from "@/components/customer/home/HomeSheets";
import { cn } from "@/lib/utils";

export default function CardUnavailable({ card, className }: { card: string; className?: string }) {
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
          <div key={agent.name} className="flex items-center gap-3 rounded-xl border bg-secondary p-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <User className="h-5 w-5" />
              <span className={cn("absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card", agent.online ? "bg-success" : "bg-muted-foreground")} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{agent.name}</span>
              <span className="block text-xs text-muted-foreground">{agent.reply}</span>
            </span>
            <span className={cn("text-xs font-medium", agent.online ? "text-primary" : "text-muted-foreground")}>{agent.online ? "Online" : "Offline"}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
