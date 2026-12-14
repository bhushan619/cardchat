import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: Record<string, unknown>) => string;
      remove: (widgetId: string) => void;
    };
  }
}

const SCRIPT_ID = "cloudflare-turnstile";
const PREVIEW_SITE_KEY = "1x00000000000000000000AA";

interface TurnstileProps {
  onVerify: (token: string) => void;
  onReset: () => void;
  siteKey?: string;
}

export default function Turnstile({ onVerify, onReset, siteKey }: TurnstileProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const verifyRef = useRef(onVerify);
  const resetRef = useRef(onReset);
  const [status, setStatus] = useState<"loading" | "ready" | "verified" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  verifyRef.current = onVerify;
  resetRef.current = onReset;

  useEffect(() => {
    let cancelled = false;
    let widgetId: string | undefined;
    const container = containerRef.current;

    const render = () => {
      if (cancelled || !container || !window.turnstile) return;
      container.replaceChildren();
      widgetId = window.turnstile.render(container, {
        sitekey: siteKey || import.meta.env.VITE_TURNSTILE_SITE_KEY || PREVIEW_SITE_KEY,
        callback: (token: string) => {
          setStatus("verified");
          verifyRef.current(token);
        },
        "expired-callback": () => {
          setStatus("ready");
          resetRef.current();
        },
        "error-callback": () => {
          setStatus("error");
          resetRef.current();
        },
      });
      setStatus("ready");
    };

    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (window.turnstile) {
      render();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.id = SCRIPT_ID;
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", render);
      script.addEventListener("error", () => setStatus("error"), { once: true });
    }

    const timeout = window.setTimeout(() => {
      if (!widgetId && !cancelled) setStatus("error");
    }, 10_000);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      script?.removeEventListener("load", render);
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [attempt, siteKey]);

  return (
    <div className="space-y-2" aria-label="Human verification">
      <div ref={containerRef} className="flex min-h-[65px] items-center justify-center" />
      {status === "loading" && <p className="text-center text-xs text-muted-foreground">Loading verification…</p>}
      {status === "verified" && <p className="text-center text-xs text-success" role="status">Verification complete</p>}
      {status === "error" && (
        <div className="text-center" role="alert">
          <p className="text-xs text-destructive">Verification failed, please try again.</p>
          <Button type="button" variant="link" size="sm" onClick={() => { setStatus("loading"); onReset(); setAttempt((value) => value + 1); }}>
            Retry verification
          </Button>
        </div>
      )}
    </div>
  );
}
