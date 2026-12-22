import { useState } from "react";
import { Link as RouterLink, useSearchParams } from "react-router-dom";
import { ArrowRight, CheckCircle2, HelpCircle, Info, Search, type LucideIcon } from "lucide-react";
import { AccountHeader, Group, Row, SectionLabel } from "./AccountParts";

export interface GuideTopic {
  id: string;
  title: string;
  icon: LucideIcon;
  description: string;
  steps: { text: string; tip?: string }[];
}

const START = "getting-started";
const GROUPS = [
  { label: "Basics", ids: ["beginner-guide", "home", "profile"] },
  { label: "Trading", ids: ["sell-card", "rates", "chat", "contacts", "agent-profile", "orders"] },
  { label: "Money & rewards", ids: ["wallet", "payments", "welcome-bonus", "rewards", "ranking"] },
  { label: "Account & safety", ids: ["security", "settings", "safety", "notifications"] },
];

/** V2 user guide: searchable topic list and one screen per topic; the topic lives in the URL. */
export default function GuideV2({ guides, backTo, supportTo }: { guides: GuideTopic[]; backTo: string; supportTo: string }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const link = (id?: string) => {
    const next = new URLSearchParams(params);
    if (id) next.set("topic", id); else next.delete("topic");
    return `?${next}`;
  };
  const byId = new Map(guides.map(g => [g.id, g]));
  const topic = byId.get(params.get("topic") ?? "");

  if (topic) {
    const group = GROUPS.find(g => g.ids.includes(topic.id))?.label ?? "Basics";
    const Icon = topic.icon;
    return (
      <div className="pb-8">
        <AccountHeader title={topic.title} subtitle={`User guide · ${group}`} backTo={link()} />
        <div className="space-y-4 px-5 pt-1">
          <div className="flex items-center gap-3 rounded-[20px] border border-primary/30 bg-primary/10 p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card"><Icon className="h-5 w-5" /></span>
            <p className="text-[14px] font-semibold leading-5">{topic.description}</p>
          </div>
          <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" /> {topic.steps.length} steps
          </p>
          <ol className="rounded-[20px] border bg-card px-4 py-2">
            {topic.steps.map((step, i) => (
              <li key={i} className="flex gap-3">
                <div className="flex flex-col items-center pt-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-[12px] font-bold text-primary">{i + 1}</span>
                  {i < topic.steps.length - 1 && <span className="mt-2 w-0.5 flex-1 bg-border" />}
                </div>
                <div className="min-w-0 flex-1 py-3.5">
                  <p className="text-[13px] leading-5">{step.text}</p>
                  {step.tip && (
                    <p className="mt-2 flex items-start gap-2 rounded-xl bg-primary/10 px-2.5 py-2 text-[11px] font-medium leading-[14px] text-primary">
                      <Info className="mt-px h-3.5 w-3.5 shrink-0" /> <span>Tip: {step.tip}</span>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const matches = (g: GuideTopic) => !q || [g.title, g.description, ...g.steps.map(s => s.text)].some(t => t.toLowerCase().includes(q));
  const start = byId.get(START);
  const groups = GROUPS.map(g => ({ ...g, topics: g.ids.map(id => byId.get(id)).filter((t): t is GuideTopic => !!t && matches(t)) })).filter(g => g.topics.length);
  const showStart = !!start && matches(start);

  return (
    <div className="pb-8">
      <AccountHeader title="User guide" subtitle="Learn how to use CardChat" backTo={backTo} />
      <div className="space-y-6 px-5 pt-1">
        <label className="flex h-12 items-center gap-3 rounded-full border bg-secondary px-4">
          <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search the guide"
            placeholder="Search the guide"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
          />
        </label>
        {showStart && start && (
          <StartCard to={link(start.id)} title={start.title} description={`${start.description} · ${start.steps.length} steps`} />
        )}
        {groups.map(g => (
          <section key={g.label}>
            <SectionLabel right={`${g.topics.length} ${g.topics.length === 1 ? "topic" : "topics"}`}>{g.label}</SectionLabel>
            <Group>
              {g.topics.map(t => <Row key={t.id} icon={t.icon} title={t.title} subtitle={t.description} to={link(t.id)} />)}
            </Group>
          </section>
        ))}
        {!showStart && groups.length === 0 && (
          <p className="py-8 text-center text-[14px] text-muted-foreground">No topics match “{query}”.</p>
        )}
        <div className="flex items-center gap-3 rounded-[20px] bg-secondary px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold leading-5">Still need help?</p>
            <p className="text-[12px] text-muted-foreground">Chat with CardChat Support</p>
          </div>
          <RouterLink to={supportTo} className="flex h-9 items-center rounded-full bg-primary px-4 text-[14px] font-bold text-primary-foreground">Chat</RouterLink>
        </div>
      </div>
    </div>
  );
}


function StartCard({ to, title, description }: { to: string; title: string; description: string }) {
  return (
    <RouterLink to={to} className="flex items-center gap-3.5 rounded-[22px] p-4 text-white" style={{ background: "linear-gradient(100deg, #4b9e7b, #0f876f)" }}>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white/20"><HelpCircle className="h-6 w-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-bold uppercase tracking-[0.08em] text-white/80">Start here</span>
        <span className="block text-[16px] font-semibold leading-6">{title}</span>
        <span className="block text-[12px] leading-4 text-white/85">{description}</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0" />
    </RouterLink>
  );
}
