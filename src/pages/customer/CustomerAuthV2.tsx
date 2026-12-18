import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, CircleHelp, Clock, Copy, Eye, EyeOff, Fingerprint, Hash, Headset, MessageSquareText, Plus, ShieldCheck, TriangleAlert, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import Turnstile from "@/components/auth/Turnstile";
import GoogleMark from "@/components/customer/v2/GoogleMark";
import { Field, InfoCard, Keypad, PinDots, StepBadge, V2TopBar, v2Ghost, v2Page, v2Primary } from "@/components/customer/v2/V2Kit";
import { BottomSheet } from "@/components/customer/sell/SellParts";
import { LIMIT_REACHED_CODES } from "@/data/customerRewardsMock";
import { aliasFor, inviteCodeError, OTP_LENGTH, passwordRules, passwordValid, PIN_LENGTH } from "@/lib/authV2";
import { normalizeEmail } from "@/lib/emailNormalization";
import { authenticateWithPasskey, getPasskeys, isPasskeySupported, registerPasskey } from "@/lib/passkeys";
import { CUSTOMER_PIN_KEY, hashPin } from "@/lib/securePin";
import { cn } from "@/lib/utils";
import art1 from "@/assets/v2-onboarding-1.png.asset.json";
import art2 from "@/assets/v2-onboarding-2.png.asset.json";
import art3 from "@/assets/v2-onboarding-3.png.asset.json";
import art4 from "@/assets/v2-onboarding-4.png.asset.json";
import splashMark from "@/assets/v2-splash-mark.png.asset.json";
import introBackground from "@/assets/v2-intro-background.png.asset.json";

const STEPS = ["splash", "intro", "welcome", "email", "verify", "alias", "invite", "secure", "pin", "ready", "signin", "recovery"] as const;
type Step = typeof STEPS[number];
const NEEDS_ACCOUNT: Step[] = ["verify", "alias", "invite", "secure", "pin", "ready"];
const HOME = "/customer/home-v2";

const SLIDES = [
  { art: art1.url, title: ["Sell gift cards", "with confidence."], text: "200,000+ successful trades on CardChat." },
  { art: art2.url, title: ["Track Every", "Trade."], text: "Follow your card from submission to payout." },
  { art: art3.url, title: ["Talk to a real", "person, 24/7."], text: "Get help with your trade, day or night." },
  { art: art4.url, title: ["Turn gift cards", "into points."], text: "Sell your card, collect points and withdraw to your bank" },
];

const heading = "text-[32px] font-semibold leading-10 tracking-tight";
const lead = "mt-3 text-[16px] leading-6 text-muted-foreground";

/** CardChat 2.0 onboarding, sign-up and sign-in. Prototype only: nothing here creates a real account. */
export default function CustomerAuthV2() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const raw = params.get("step") as Step | null;
  const step: Step = raw && STEPS.includes(raw) ? raw : "splash";
  const go = useCallback((next: Step, replace = false) => {
    setParams((prev) => { const p = new URLSearchParams(prev); p.set("step", next); return p; }, { replace });
  }, [setParams]);

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [invite, setInvite] = useState("");
  const [inviteApplied, setInviteApplied] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [hasPasskeys, setHasPasskeys] = useState(() => getPasskeys().length > 0);
  const [passkeyBusy, setPasskeyBusy] = useState(false);

  useEffect(() => { void isPasskeySupported().then(setPasskeySupported); }, []);
  useEffect(() => { setError(""); }, [step]);

  const identity = useMemo(() => {
    try { return email.trim() ? normalizeEmail(email.trim()) : null; } catch { return null; }
  }, [email]);
  const alias = useMemo(() => aliasFor(identity?.normalized ?? "cardchat"), [identity]);
  const onVerify = useCallback((value: string) => setToken(value), []);
  const onReset = useCallback(() => setToken(""), []);

  useEffect(() => {
    if (NEEDS_ACCOUNT.includes(step) && !identity) go("email", true);
  }, [step, identity, go]);

  const checkedEmail = () => {
    if (!identity) { setError("Enter a valid email address."); return false; }
    if (!token) { setError("Complete verification before continuing."); return false; }
    return true;
  };

  const signInWithPasskey = async () => {
    setPasskeyBusy(true); setError("");
    try { await authenticateWithPasskey(); navigate(HOME); }
    catch { setError("Biometric sign-in failed. Use your email and password instead."); }
    finally { setPasskeyBusy(false); }
  };

  const enablePasskey = async () => {
    setPasskeyBusy(true);
    try { await registerPasskey(identity?.original ?? email.trim()); setHasPasskeys(true); toast.success("Biometric sign-in enabled"); }
    catch { toast.error("Biometric setup was not completed. You can still sign in with email."); }
    finally { setPasskeyBusy(false); }
  };

  const openSupport = (helpEmail: string) => {
    setHelpOpen(false);
    navigate("/customer/support-chat?version=v2", { state: { email: helpEmail.trim() || undefined } });
  };

  const social = (
    <div className="pt-2">
      <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" /> or continue with <span className="h-px flex-1 bg-border" />
      </div>
      <div className="mt-5 space-y-3">
        <button
          type="button" onClick={() => (step === "signin" ? navigate(HOME) : go("alias"))}
          className="flex h-[54px] w-full items-center justify-center rounded-full bg-black text-[16px] font-medium text-white dark:bg-white dark:text-black"
        >
          Continue with Apple
        </button>
        <button
          type="button" onClick={() => (step === "signin" ? navigate(HOME) : go("alias"))}
          className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-full border border-[#747775] bg-white text-[16px] font-medium text-[#1F1F1F] dark:border-[#8E918F] dark:bg-[#131314] dark:text-[#E3E3E3]"
        >
          <GoogleMark /> Continue with Google
        </button>
      </div>
    </div>
  );

  const identityNote = identity && identity.original.normalize("NFC") !== identity.normalized && (
    <p className="rounded-xl bg-primary/10 p-2.5 text-[12px] leading-4 text-muted-foreground">
      Account identity: <span className="font-semibold text-foreground">{identity.normalized}</span>. Your code is still sent to the email you entered.
    </p>
  );
  const verification = (
    <>
      <Turnstile siteKey={import.meta.env.VITE_CUSTOMER_TURNSTILE_SITE_KEY} onVerify={onVerify} onReset={onReset} />
      {error && <p role="alert" className="text-[12px] text-destructive">{error}</p>}
    </>
  );
  const help = helpOpen && <HelpSheet email={email} onClose={() => setHelpOpen(false)} onChat={openSupport} onRetry={() => { setHelpOpen(false); go("signin"); }} />;

  if (step === "splash") return <Splash onDone={() => go("intro", true)} />;
  if (step === "intro") return <Intro onDone={() => go("welcome")} />;

  if (step === "welcome") {
    return (
      <div className={cn(v2Page, "bg-[#0b2219] text-white")}>
        <div className="flex flex-1 flex-col justify-end overflow-hidden px-7">
          <div className="relative mx-auto h-[250px] w-full max-w-[337px]" aria-hidden="true">
            <GiftCard className="left-[4%] top-[70px] -rotate-6 bg-[#ebeef2] text-[#0b2219]" brand="apple" value="$200" />
            <GiftCard className="left-[33%] top-[38px] rotate-6 bg-gradient-to-br from-[#fe766e] to-[#d02c31] text-[#0b2219]" brand="Gift card" value="" />
            <GiftCard className="left-[16%] top-[94px] bg-gradient-to-br from-[#feb456] to-[#cb8415] text-white" brand="amazon" value="$100" />
          </div>
          <p className="mt-8 text-[10px] font-bold uppercase tracking-[0.08em] text-[#b2dcc8]">Welcome to CardChat</p>
          <h1 className={cn(heading, "mt-3")}>A smarter way to<br />trade gift cards.</h1>
          <p className="mt-3 text-[16px] leading-6 text-[#b2dcc8]">Sell. Chat. Get paid. All in one place.</p>
        </div>
        <div className="space-y-4 px-7 pb-7 pt-8">
          <button type="button" onClick={() => go("email")} className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-[#b2dcc8] text-[16px] font-semibold text-[#0b2219]">
            Create an account <ArrowRight className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go("signin")} className="flex h-12 w-full items-center justify-center rounded-2xl border border-[#2d6a53] text-[14px] font-semibold">
            Sign in
          </button>
          <p className="text-center text-[12px] text-[#b2dcc8]">
            Having trouble signing in?{" "}
            <button type="button" onClick={() => setHelpOpen(true)} className="font-semibold underline-offset-4 hover:underline">Get help</button>
          </p>
        </div>
        {help}
      </div>
    );
  }

  if (step === "email") {
    return (
      <Screen onBack={() => go("welcome")} action={<TopAction onClick={() => go("signin")}>Sign in</TopAction>}>
        <h1 className={heading}>Create your account</h1>
        <p className={lead}>Enter your email to get started.</p>
        <form className="mt-6 space-y-5" onSubmit={(e) => { e.preventDefault(); if (checkedEmail()) go("verify"); }}>
          <Field label="Email address" id="v2-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
          {identityNote}
          <InfoCard title="Verify your email">We’ll send a {OTP_LENGTH}-digit code to this address.</InfoCard>
          {verification}
          <button type="submit" className={v2Primary} disabled={!token}>Continue</button>
        </form>
        {social}
      </Screen>
    );
  }

  if (step === "verify") {
    return <VerifyStep email={identity?.original ?? email} onBack={() => go("email")} onDone={() => go("alias")} />;
  }

  if (step === "alias") {
    const copy = async () => {
      try { await navigator.clipboard.writeText(alias); toast.success("Alias copied"); } catch { toast.error("Could not copy the alias"); }
    };
    return (
      <Screen onBack={() => go("email")} footer={<button type="button" className={v2Primary} onClick={() => go("invite")}>Continue</button>}>
        <h1 className={heading}>Meet your alias</h1>
        <p className={lead}>For your privacy, support agents only see your alias — never your real name.</p>
        <div className="mt-6 flex items-center gap-4 rounded-3xl bg-card px-6 py-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-primary/15 text-primary"><UserRound className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Your alias</p>
            <p className="text-[24px] font-bold leading-8 tracking-wide" data-testid="v2-alias">{alias}</p>
          </div>
          <button type="button" onClick={copy} className="flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-[12px] font-bold text-primary-foreground">
            <Copy className="h-3.5 w-3.5" /> Copy alias
          </button>
        </div>
        <ul className="mt-6 space-y-3.5">
          {[
            [MessageSquareText, "Used in every support chat and trade"],
            [ShieldCheck, "Only system admins can see your real identity"],
            [Hash, "It's also your referral code"],
          ].map(([Icon, text]) => (
            <li key={text as string} className="flex items-center gap-3 text-[13px] text-muted-foreground">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
              {text as string}
            </li>
          ))}
        </ul>
      </Screen>
    );
  }

  if (step === "invite") {
    const apply = () => {
      const problem = inviteCodeError(invite, alias, LIMIT_REACHED_CODES);
      if (problem) return setError(problem);
      setInviteApplied(invite.trim().toUpperCase());
      go("secure");
    };
    return (
      <Screen
        onBack={() => go("alias")}
        footer={<>
          <button type="button" className={v2Primary} onClick={apply} disabled={!invite.trim()}>Apply code</button>
          <button type="button" className={v2Ghost} onClick={() => { setInviteApplied(""); go("secure"); }}>Skip for now</button>
        </>}
      >
        <StepBadge>Optional</StepBadge>
        <h1 className={cn(heading, "mt-3")}>Got an invite code?</h1>
        <p className={lead}>Enter a 6-character code or alias from a friend.</p>
        <div className="mt-6">
          <Field
            label="Invite code" id="v2-invite" placeholder="e.g. BDYA12" maxLength={6} autoCapitalize="characters" className="uppercase tracking-wider"
            value={invite} onChange={(e) => { setInvite(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase()); setError(""); }}
            error={error || undefined} helper="You can also add it later from Rewards."
          />
        </div>
      </Screen>
    );
  }

  if (step === "secure") {
    const rules = passwordRules(password);
    return (
      <Screen
        onBack={() => go("invite")}
        footer={<button type="button" className={v2Primary} disabled={!name.trim() || !passwordValid(password)} onClick={() => go("pin")}>Continue</button>}
      >
        <h1 className={heading}>Secure your account</h1>
        <p className={lead}>Add your name and choose a strong password.</p>
        {inviteApplied && <p className="mt-3 text-[12px] font-semibold text-primary">Invite code {inviteApplied} applied</p>}
        <div className="mt-6 space-y-3">
          <Field label="Full name" id="v2-name" autoComplete="name" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} />
          <Field
            label="Password" id="v2-password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a password"
            value={password} onChange={(e) => setPassword(e.target.value)}
            trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
          />
        </div>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Password rules">
          {([["8+ characters", rules.length], ["Uppercase", rules.uppercase], ["Number", rules.number]] as const).map(([label, met]) => (
            <li key={label} data-met={met} className={cn("flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold", met ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground")}>
              {met ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />} {label}
              <span className="sr-only">{met ? " — met" : " — not met yet"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5"><InfoCard title="Keep your account safe">Use a unique password you haven’t used elsewhere.</InfoCard></div>
      </Screen>
    );
  }

  if (step === "pin") return <PinStep onBack={() => go("secure")} onDone={() => go("ready")} />;

  if (step === "ready") {
    return (
      <div className={v2Page}>
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <span className="flex h-40 w-40 items-center justify-center rounded-full bg-primary/10">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check className="h-11 w-11" strokeWidth={3} /></span>
          </span>
          <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.08em] text-primary">Account created</p>
          <h1 className={cn(heading, "mt-4")}>Welcome to<br />CardChat</h1>
          <p className={lead}>Your account is ready to start trading.</p>
        </div>
        <div className="space-y-2 px-6 pb-7">
          <button type="button" className={v2Primary} onClick={() => navigate(HOME)}>Start trading</button>
          {passkeySupported && !hasPasskeys && (
            <button type="button" className={v2Ghost} disabled={passkeyBusy} onClick={enablePasskey}>
              <Fingerprint className="h-5 w-5" /> {passkeyBusy ? "Waiting for device…" : "Enable biometric sign-in"}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (step === "recovery") {
    return (
      <Screen
        onBack={() => go("signin")}
        footer={<>
          {!resetSent && (
            <button type="button" className={v2Primary} onClick={() => (identity ? setResetSent(true) : setError("Enter a valid email address."))}>Send reset link</button>
          )}
          <button type="button" className="w-full py-2 text-center text-[13px] text-muted-foreground" onClick={() => { setResetSent(false); go("signin"); }}>Back to sign in</button>
        </>}
      >
        <StepBadge>Account recovery</StepBadge>
        <h1 className={cn(heading, "mt-3")}>Reset your password</h1>
        <p className={lead}>Enter your email to receive a secure reset link.</p>
        <div className="mt-6 space-y-5">
          <Field
            label="Email address" id="v2-recovery-email" type="email" autoComplete="email" placeholder="you@example.com" disabled={resetSent}
            value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} error={error || undefined} helper="Use the email you signed up with"
          />
          {resetSent ? (
            <div role="status"><InfoCard title="Check your inbox">If {identity?.original} is linked to an account, reset instructions are on their way.</InfoCard></div>
          ) : (
            <InfoCard title="Check your inbox">We’ll send instructions if the address is linked to an account.</InfoCard>
          )}
        </div>
      </Screen>
    );
  }

  // Sign in
  return (
    <Screen onBack={() => go("welcome")} action={<TopAction onClick={() => setHelpOpen(true)}>Help</TopAction>} overlay={help}>
      <StepBadge>Welcome back</StepBadge>
      <h1 className={cn(heading, "mt-3")}>Sign in to CardChat</h1>
      <p className={lead}>Access your account securely.</p>
      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!checkedEmail()) return;
          if (!password) return setError("Enter your password.");
          navigate(HOME);
        }}
      >
        <Field label="Email address" id="v2-signin-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
        <Field
          label="Password" id="v2-signin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Your password"
          value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }}
          trailing={<PasswordToggle shown={showPassword} onToggle={() => setShowPassword((v) => !v)} />}
        />
        <button type="button" className="text-[14px] font-semibold text-primary" onClick={() => go("recovery")}>Forgot password?</button>
        {verification}
        <button type="submit" className={v2Primary} disabled={!token || passkeyBusy}>Sign in</button>
        {passkeySupported && hasPasskeys && (
          <button type="button" className={v2Ghost} disabled={passkeyBusy} onClick={signInWithPasskey}>
            <Fingerprint className="h-5 w-5" /> {passkeyBusy ? "Waiting for device…" : "Sign in with biometrics"}
          </button>
        )}
      </form>
      {social}
    </Screen>
  );
}

function Screen({ onBack, action, footer, overlay, children }: { onBack: () => void; action?: ReactNode; footer?: ReactNode; overlay?: ReactNode; children: ReactNode }) {
  return (
    <div className={v2Page}>
      <V2TopBar onBack={onBack} right={action} />
      <main className="flex-1 overflow-y-auto px-6 pb-6 pt-4">{children}</main>
      {footer && <div className="shrink-0 space-y-2 px-6 pb-6 pt-2">{footer}</div>}
      {overlay}
    </div>
  );
}

function TopAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return <button type="button" onClick={onClick} className="px-1 text-[14px] font-bold text-muted-foreground hover:text-foreground">{children}</button>;
}

function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={onToggle} className="text-muted-foreground">
      {shown ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
    </button>
  );
}

function GiftCard({ className, brand, value }: { className: string; brand: string; value: string }) {
  return (
    <div className={cn("absolute h-[145px] w-[235px] rounded-[20px] p-5 shadow-xl", className)}>
      <p className="text-[24px] font-bold leading-8">{brand}</p>
      <span className="absolute right-5 top-5 h-[23px] w-8 rounded-[5px] bg-[#fecb90]" />
      <p className="absolute bottom-3 left-5 text-[32px] font-semibold leading-10">{value}</p>
      <p className="absolute bottom-5 right-5 text-[11px] font-medium">GIFT CARD</p>
    </div>
  );
}

function Splash({ onDone }: { onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const id = window.setTimeout(() => done.current(), 2600);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <button
      type="button" aria-label="CardChat is loading. Skip" onClick={onDone}
      className={cn(v2Page, "v2-intro v2-signature-splash w-full items-center justify-center px-7")}
    >
      <span className="v2-signature-content relative z-10 flex w-full flex-col items-center">
        <img src={splashMark.url} alt="" width={88} height={88} className="h-[88px] w-[88px] object-contain drop-shadow-lg" />
        <span className="mt-4 text-[32px] font-bold leading-10 tracking-tight">CardChat</span>
        <span className="mt-3 text-sm text-muted-foreground">Trusted gift card exchange</span>
        <span className="mt-10 flex w-full max-w-[260px] flex-col gap-4">
          {[
            { icon: ShieldCheck, text: "Bank-Grade Security" },
            { icon: Clock, text: "Instant Settlements" },
            { icon: Headset, text: "24/7 Live Support" },
            { icon: Hash, text: "$50M+ Traded since 2019" },
          ].map(({ icon: Icon, text }, i) => (
            <span key={text} className="v2-signature-pill flex min-h-10 items-center justify-center gap-2 rounded-full bg-card px-3 py-2 text-[14px] font-bold text-primary" style={{ animationDelay: `${i * 100}ms` }}>
              <Icon className="h-4 w-4 shrink-0" />{text}
            </span>
          ))}
        </span>
      </span>
    </button>
  );
}

function Intro({ onDone }: { onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const last = index === SLIDES.length - 1;
  const move = (direction: number) => setIndex((current) => Math.max(0, Math.min(SLIDES.length - 1, current + direction)));
  return (
    <div className={cn(v2Page, "v2-intro")}>
      <div className="v2-intro-backdrop" aria-hidden="true">
        <img src={introBackground.url} alt="" className="v2-intro-background" />
      </div>
      <div className="relative z-10 flex h-20 shrink-0 items-center justify-end px-7 pt-5">
        {!last && <button type="button" onClick={onDone} className="text-[16px] text-muted-foreground">Skip</button>}
      </div>
      <div
        className="v2-intro-carousel relative z-10 min-h-0 flex-1 touch-pan-y outline-none"
        role="region" aria-label="Onboarding slides" tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1);
          }
        }}
        onPointerDown={(event) => {
          pointerStart.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerCancel={() => { pointerStart.current = null; }}
        onPointerUp={(event) => {
          const start = pointerStart.current;
          pointerStart.current = null;
          if (!start) return;
          const dx = event.clientX - start.x;
          const dy = event.clientY - start.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
        }}
      >
        <div className="v2-intro-track flex h-full" style={{ transform: `translateX(-${index * 100}%)` }}>
          {SLIDES.map((slide, i) => (
            <div key={slide.art} aria-hidden={i !== index} className="v2-intro-slide w-full shrink-0 px-7 text-center">
              <div className="v2-intro-art mx-auto flex h-[200px] w-[200px] items-center justify-center rounded-full">
                <img src={slide.art} alt="" draggable={false} className="v2-intro-artwork h-[145px] w-[170px] object-contain" />
              </div>
              <h1 className={cn(heading, "mt-7")}>
                {slide.title[0]}<br /><span className="text-primary">{slide.title[1]}</span>
              </h1>
              <p className="mx-auto mt-4 max-w-[310px] text-[16px] leading-6 text-muted-foreground">
                {i === 0 ? <><strong className="font-semibold text-primary">200,000+</strong> successful trades<br />on CardChat.</> : slide.text}
              </p>
            </div>
          ))}
        </div>
      </div>
      <div className="relative z-10 shrink-0 px-6 pb-7">
        <div className="mb-7 flex justify-center gap-1.5" role="group" aria-label={`Slide ${index + 1} of ${SLIDES.length}`}>
          {SLIDES.map((slide, i) => (
            <button
              key={slide.art} type="button" aria-label={`Go to slide ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)}
              className={cn("v2-intro-dot h-1.5 rounded-full", i === index ? "w-6 bg-primary" : "w-4 bg-card")}
            />
          ))}
        </div>
        <button type="button" className={cn(v2Primary, "rounded-full")} onClick={() => (last ? onDone() : move(1))}>
          {last ? "Get started" : "Next"} <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

function VerifyStep({ email, onBack, onDone }: { email: string; onBack: () => void; onDone: () => void }) {
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(""));
  const [seconds, setSeconds] = useState(60);
  const cells = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => {
    if (seconds <= 0) return;
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [seconds]);
  const complete = digits.every(Boolean);
  const set = (i: number, value: string) => {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) {
      const next = Array(OTP_LENGTH).fill("").map((_, k) => clean[k] ?? "");
      setDigits(next);
      cells.current[Math.min(clean.length, OTP_LENGTH) - 1]?.focus();
      return;
    }
    setDigits((prev) => prev.map((d, k) => (k === i ? clean : d)));
    if (clean && i < OTP_LENGTH - 1) cells.current[i + 1]?.focus();
  };
  return (
    <Screen onBack={onBack} footer={<button type="button" className={v2Primary} disabled={!complete} onClick={onDone}>Verify</button>}>
      <h1 className={heading}>Check your inbox</h1>
      <p className={lead}>Enter the {OTP_LENGTH}-digit code sent to your email.</p>
      <p className="mt-5 text-[14px] font-semibold text-primary">
        <span className="break-all">{email}</span> · <button type="button" onClick={onBack} className="underline-offset-4 hover:underline">Change</button>
      </p>
      <div className="mt-6 flex justify-between gap-3" role="group" aria-label="Verification code">
        {digits.map((d, i) => (
          <input
            key={i} ref={(el) => { cells.current[i] = el; }} aria-label={`Digit ${i + 1}`} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={OTP_LENGTH} value={d} onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === "Backspace" && !d && i > 0) cells.current[i - 1]?.focus(); }}
            className="h-[76px] w-full max-w-[76px] rounded-2xl border bg-card text-center text-[24px] font-bold outline-none focus:border-primary"
          />
        ))}
      </div>
      <p className="mt-6 text-[12px] text-muted-foreground">
        {seconds > 0
          ? `Resend code in 0:${String(seconds).padStart(2, "0")}`
          : <button type="button" className="font-semibold text-primary" onClick={() => { setSeconds(60); toast.info("New code sent"); }}>Resend code</button>}
      </p>
      <p className="mt-2 text-[12px] text-muted-foreground">The code expires in 5 minutes · 3 attempts</p>
    </Screen>
  );
}

function PinStep({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const [first, setFirst] = useState("");
  const [pin, setPin] = useState("");
  const [mismatch, setMismatch] = useState(false);
  const confirming = first.length === PIN_LENGTH;
  const add = (digit: string) => {
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + digit;
    setMismatch(false);
    if (next.length < PIN_LENGTH) return setPin(next);
    if (!confirming) { setFirst(next); setPin(""); return; }
    if (next !== first) { setMismatch(true); setFirst(""); setPin(""); return; }
    setPin(next);
    void hashPin(next).then((hashed) => { sessionStorage.setItem(CUSTOMER_PIN_KEY, hashed); onDone(); });
  };
  return (
    <div className={v2Page}>
      <V2TopBar onBack={confirming ? () => { setFirst(""); setPin(""); } : onBack} />
      <main className="flex-1 overflow-y-auto px-6 pt-4">
        <h1 className={heading}>{confirming ? "Confirm your PIN" : "Set your PIN"}</h1>
        <p className={lead}>{confirming ? "Enter the same digits again." : `Choose ${PIN_LENGTH} digits to approve trades and withdrawals.`}</p>
        <div className="mt-8"><PinDots length={PIN_LENGTH} filled={pin.length} /></div>
        <p role={mismatch ? "alert" : undefined} className={cn("mt-4 text-center text-[12px]", mismatch ? "text-destructive" : "text-muted-foreground")}>
          {mismatch ? "The PINs did not match. Choose your PIN again." : "Keep your PIN private."}
        </p>
      </main>
      <div className="shrink-0 px-6 pb-7"><Keypad onDigit={add} onDelete={() => setPin((p) => p.slice(0, -1))} /></div>
    </div>
  );
}

function HelpSheet({ email, onClose, onChat, onRetry }: { email: string; onClose: () => void; onChat: (email: string) => void; onRetry: () => void }) {
  const [value, setValue] = useState(email);
  return (
    <div className="text-foreground">
      <BottomSheet label="Trouble signing in?" onClose={onClose}>
        <div className="flex items-start gap-3">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary"><CircleHelp className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[20px] font-bold leading-7">Trouble signing in?</h2>
            <p className="mt-1 text-[12px] leading-4 text-muted-foreground">Enter the email you signed up with and our support team will help you get back in.</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-5">
          <Field label="Email address" id="v2-help-email" type="email" autoComplete="email" placeholder="you@example.com" value={value} onChange={(e) => setValue(e.target.value)} helper="We'll use this to find your account." />
        </div>
        <div className="mt-5 overflow-hidden rounded-[18px] border">
          <p className="px-3.5 py-3 text-[10px] font-bold uppercase tracking-[0.08em]">Common issues</p>
          {["Didn't receive the verification code", "Account locked after too many attempts", "Signed up with Apple or Google"].map((issue) => (
            <p key={issue} className="flex items-center gap-2.5 px-3.5 py-2 text-[12px] text-muted-foreground"><TriangleAlert className="h-4 w-4 shrink-0 text-warning" /> {issue}</p>
          ))}
        </div>
        <div className="mt-5 space-y-2">
          <button type="button" className={v2Primary} onClick={() => onChat(value)}><Headset className="h-5 w-5" /> Chat with support</button>
          <button type="button" className={v2Ghost} onClick={onRetry}>Try signing in again</button>
          <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-muted-foreground"><Clock className="h-3 w-3" /> Support is available 24/7</p>
        </div>
      </BottomSheet>
    </div>
  );
}
