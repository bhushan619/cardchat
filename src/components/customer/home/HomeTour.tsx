import { ArrowRight, MessageCircle } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
const steps = [
  { target: "selectors", title: "Pick your card, currency & type", text: "Choose a gift card, currency and card type — E-Code or Physical. The payout and price chart below update instantly!" },
  { target: "trend", title: "Watch the market move", text: "See what a $100 card pays right now and how the price has moved. Green means up — and the diamonds mark the moments you traded!" },
  { target: "rates", title: "Fresh rates, every minute", text: "Each card here is a live offer. Tap one you like and we'll connect you with an agent at that price. No stale deals here!" },
  { target: "navigation", title: "Your trading toolkit", text: "Chat with verified agents, find agents in Contacts, and manage your wallet, banks and security under Me." },
  { target: "sell", title: "Ready? Sell your card!", text: "Tap Sell to pick an agent and start your trade — we'll send them today's rate automatically. Let's make some points!" },
];
export default function HomeTour({ step, onNext, onSkip }: { step: number; onNext: () => void; onSkip: () => void }) {
 const [rect, setRect] = useState<DOMRect | null>(null);
 useLayoutEffect(()=>{
  if(step < 0) return;
  const el=document.querySelector(`[data-v2-tour="${steps[step].target}"]`);
  const update=()=>setRect(el?.getBoundingClientRect() ?? null);
  el?.scrollIntoView({block:"nearest"});update();window.addEventListener("resize",update);document.addEventListener("scroll",update,true);
  return ()=>{window.removeEventListener("resize",update);document.removeEventListener("scroll",update,true);};
 },[step]);
 if(step < 0) return <Dialog open onOpenChange={open=>!open && onSkip()}><DialogContent hideClose className="max-w-[310px] rounded-3xl text-center"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-white shadow-lg"><MessageCircle className="h-9 w-9"/></span><span className="text-[10px] text-accent">◷ Takes 30 seconds</span><DialogTitle>Welcome to CardChat!</DialogTitle><DialogDescription className="text-xs">Want a quick tour? We'll show you live rates, your filters and how to sell a card in just a few taps.</DialogDescription><button className="v2-home-primary" onClick={onNext}>Yes, show me</button><button className="text-xs text-muted-foreground" onClick={onSkip}>No, thanks</button></DialogContent></Dialog>;
 const current=steps[step];
 const below=rect && rect.bottom+235 < window.innerHeight;
 const top=rect ? Math.max(12,below ? rect.bottom+18 : rect.top-235) : 180;
 const left=rect ? Math.max(12,Math.min(rect.left+12,window.innerWidth-332)) : 12;
 return <div className="fixed inset-0 z-[80]" aria-label="Home guided tour"><div className="absolute inset-0" onClick={onSkip}/>{rect && <div className="pointer-events-none fixed rounded-xl border-[3px] border-white shadow-[0_0_0_9999px_rgba(10,22,24,0.55)]" style={{top:rect.top-4,left:rect.left-4,width:rect.width+8,height:rect.height+8}}/>}<section role="dialog" aria-modal="true" aria-labelledby="v2-tour-title" className="fixed w-[min(320px,calc(100vw-24px))] rounded-3xl border border-accent/20 bg-card p-5 shadow-xl" style={{top,left}}><div className="mb-4 flex items-center justify-between"><div className="flex gap-1">{steps.map((_,i)=><span key={i} className={`h-1 w-5 rounded-full ${i<=step ? "bg-accent" : "bg-muted"}`}/>)}</div><span className="text-[11px] text-muted-foreground">{step+1} of 5</span></div><h2 id="v2-tour-title" className="text-sm font-bold">{current.title}</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{current.text}</p><div className="mt-5 flex items-center justify-between"><button autoFocus onClick={onSkip} className="text-xs text-muted-foreground">Skip</button><button onClick={onNext} className="flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-white">{step===4 ? "Let's Go!" : "Next"}<ArrowRight className="h-3 w-3"/></button></div></section></div>;
}
