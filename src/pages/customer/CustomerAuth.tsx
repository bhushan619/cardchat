import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import Logo from "@/components/Logo";
import { useState, useCallback, useEffect, useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail, Apple, Chrome, Shield, LifeBuoy, Fingerprint } from "lucide-react";
import SplashScreen from "@/components/customer/SplashScreen";
import OnboardingSlides from "@/components/customer/OnboardingSlides";
import Turnstile from "@/components/auth/Turnstile";
import { normalizeEmail } from "@/lib/emailNormalization";
import { authenticateWithPasskey, getPasskeys, isPasskeySupported, registerPasskey } from "@/lib/passkeys";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Phase = "splash" | "onboarding" | "auth";
type Step = "welcome" | "method" | "otp" | "alias";

export default function CustomerAuth() {
  const [phase, setPhase] = useState<Phase>("splash");
  const [step, setStep] = useState<Step>("welcome");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportEmail, setSupportEmail] = useState("");
  const [intent, setIntent] = useState<"register" | "login">("register");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [authError, setAuthError] = useState("");
  const [passkeySupported, setPasskeySupported] = useState(false);
  const [hasPasskeys, setHasPasskeys] = useState(() => getPasskeys().length > 0);
  const [passkeyPrompt, setPasskeyPrompt] = useState(false);
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const { navigate } = useCustomerNavigation();

  useEffect(() => {
    void isPasskeySupported().then(setPasskeySupported);
  }, []);

  const emailIdentity = useMemo(() => {
    if (!email.trim()) return null;
    try {
      return normalizeEmail(email.trim());
    } catch {
      return null;
    }
  }, [email]);

  const handleSplashComplete = useCallback(() => setPhase("onboarding"), []);
  const handleOnboardingComplete = useCallback(() => setPhase("auth"), []);
  const handleTurnstileVerify = useCallback((token: string) => setTurnstileToken(token), []);
  const handleTurnstileReset = useCallback(() => setTurnstileToken(""), []);

  const sendOtp = () => {
    setAuthError("");
    try {
      normalizeEmail(email.trim());
      if (!turnstileToken) {
        setAuthError("Complete verification before continuing.");
        return;
      }
      setStep("otp");
    } catch {
      setAuthError("Enter a valid email address.");
    }
  };

  const verifyOtp = () => {
    if (intent === "register" && passkeySupported && getPasskeys().length === 0) {
      setPasskeyPrompt(true);
      return;
    }
    setStep("alias");
  };

  const enablePasskey = async () => {
    setPasskeyLoading(true);
    setAuthError("");
    try {
      await registerPasskey(emailIdentity?.original ?? email.trim());
      setHasPasskeys(true);
      setPasskeyPrompt(false);
      setStep("alias");
    } catch {
      setAuthError("Biometric setup was not completed. You can use email instead.");
    } finally {
      setPasskeyLoading(false);
    }
  };

  const loginWithPasskey = async () => {
    setPasskeyLoading(true);
    setAuthError("");
    try {
      await authenticateWithPasskey();
      navigate("/customer");
    } catch {
      setAuthError("Biometric login failed. Use email instead?");
    } finally {
      setPasskeyLoading(false);
    }
  };

  const openSupportChat = () => {
    setSupportOpen(false);
    navigate("/customer/support-chat", { state: { email: supportEmail.trim() || undefined } });
  };

  const supportDialog = (
    <Dialog open={supportOpen} onOpenChange={setSupportOpen}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">Having trouble signing in?</DialogTitle>
          <DialogDescription>
            Enter the email you use for CardChat and we'll connect you with sign-in support.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-1">
          <div>
            <label className="text-sm font-medium">Email Address</label>
            <Input
              className="mt-1"
              placeholder="Enter your email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && openSupportChat()}
            />
          </div>
          <Button
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-11"
            onClick={openSupportChat}
          >
            <LifeBuoy className="w-4 h-4 mr-2" /> Chat with support
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );

  const passkeyDialog = (
    <Dialog open={passkeyPrompt} onOpenChange={(open) => { setPasskeyPrompt(open); if (!open) setAuthError(""); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-heading">
            <Fingerprint className="w-5 h-5 text-accent" /> Enable biometric login?
          </DialogTitle>
          <DialogDescription>
            Use Face ID, fingerprint or your device PIN for faster access next time. Email + OTP remains available.
          </DialogDescription>
        </DialogHeader>
        {authError && <p className="text-xs text-destructive" role="alert">{authError}</p>}
        <div className="space-y-2">
          <Button className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={passkeyLoading} onClick={enablePasskey}>
            {passkeyLoading ? "Waiting for device…" : "Enable passkey"}
          </Button>
          <Button variant="outline" className="w-full" disabled={passkeyLoading} onClick={() => { setPasskeyPrompt(false); setAuthError(""); setStep("alias"); }}>
            Not now
          </Button>
        </div>
        <p className="text-[10px] text-muted-foreground">Prototype device ceremony. Production account protection requires server verification.</p>
      </DialogContent>
    </Dialog>
  );

  const troubleLink = (
    <button
      onClick={() => setSupportOpen(true)}
      className="mt-6 text-sm text-muted-foreground hover:text-accent transition-colors underline-offset-4 hover:underline"
    >
      Having trouble signing in?
    </button>
  );

  if (phase === "splash") {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  if (phase === "onboarding") {
    return <OnboardingSlides onComplete={handleOnboardingComplete} />;
  }

  if (step === "welcome") {
    return (
      <div className="flex flex-col h-[100dvh] max-w-md mx-auto bg-background border-x text-center">
        {supportDialog}
        {/* Centered content — banner above logo with breathing room */}
        <div className="flex-1 flex flex-col items-center justify-center p-8">
          <div className="w-full rounded-xl bg-accent/10 px-5 py-4 text-center animate-[fade-in_0.4s_ease-out]">
            <p className="font-heading text-base font-bold text-accent">Register and Start Trading</p>
            <p className="text-sm mt-1.5 leading-relaxed text-foreground">
              Earn 1% on Every Trade, with a Maximum Reward of 100,000 Points 🎁
            </p>
            <p className="text-sm mt-1.5 leading-relaxed text-foreground">The More You Trade, The More You Earn</p>
          </div>
          <div className="mt-12">
            <Logo className="w-20 h-20 mb-6" />
          </div>
          <h1 className="font-heading text-3xl font-bold mb-2">CardChat</h1>
          <p className="text-muted-foreground mb-8">Sell your gift cards easily and securely</p>
          <Button
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-12 text-base"
            onClick={() => { setIntent("register"); setStep("method"); }}
          >
            Register now and start earning
          </Button>
          <Button
            variant="outline"
            className="w-full mt-2 bg-transparent border-border !text-foreground hover:!bg-accent/10 hover:!text-accent hover:!border-accent/40"
            onClick={() => { setIntent("login"); setStep("method"); }}
          >
            I already have an account
          </Button>
          {troubleLink}
        </div>
      </div>
    );
  }

  if (step === "method") {
    return (
      <div className="flex flex-col min-h-[100dvh] max-w-md mx-auto bg-background border-x p-8">
        {supportDialog}
        <h2 className="font-heading text-2xl font-bold mb-2">{intent === "register" ? "Create Account" : "Sign In"}</h2>
        <p className="text-muted-foreground text-sm mb-6">Choose your preferred method</p>
        <div className="space-y-3">
          {passkeySupported && hasPasskeys && (
            <Button variant="outline" className="w-full h-12 justify-start gap-3 text-sm" disabled={passkeyLoading} onClick={loginWithPasskey}>
              <Fingerprint className="w-5 h-5 text-accent" /> {passkeyLoading ? "Waiting for device…" : "Sign in with biometrics"}
            </Button>
          )}
          <Button variant="outline" className="w-full h-12 justify-start gap-3 text-sm" onClick={() => setStep("otp")}>
            <Apple className="w-5 h-5" /> Continue with Apple
          </Button>
          <Button variant="outline" className="w-full h-12 justify-start gap-3 text-sm" onClick={() => setStep("otp")}>
            <Chrome className="w-5 h-5" /> Continue with Google
          </Button>
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 border-t" />
            <span className="text-xs text-muted-foreground">or</span>
            <div className="flex-1 border-t" />
          </div>
          <div>
            <label className="text-sm font-medium">Email Address</label>
            <Input
              className="mt-1"
              placeholder="Enter your email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setAuthError(""); }}
            />
            {emailIdentity && emailIdentity.original.normalize("NFC") !== emailIdentity.normalized && (
              <p className="mt-2 rounded-md bg-accent/10 p-2 text-[11px] leading-relaxed text-muted-foreground">
                Account identity: <span className="font-medium text-foreground">{emailIdentity.normalized}</span>. Your code will still be sent to the email you entered.
              </p>
            )}
          </div>
          <Turnstile
            siteKey={import.meta.env.VITE_CUSTOMER_TURNSTILE_SITE_KEY}
            onVerify={handleTurnstileVerify}
            onReset={handleTurnstileReset}
          />
          {authError && <p className="text-xs text-destructive" role="alert">{authError}</p>}
          <Button
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-12"
            disabled={!turnstileToken || passkeyLoading}
            onClick={sendOtp}
          >
            <Mail className="w-4 h-4 mr-2" /> Send OTP
          </Button>
          <p className="text-center text-[10px] text-muted-foreground">Preview verification uses Cloudflare's test widget. Production requires server-side token verification.</p>
        </div>
        <div className="text-center">{troubleLink}</div>
      </div>
    );
  }

  if (step === "otp") {
    return (
      <div className="flex flex-col h-[100dvh] max-w-md mx-auto bg-background border-x p-8">
        {passkeyDialog}
        <h2 className="font-heading text-2xl font-bold mb-2">Enter OTP</h2>
        <p className="text-muted-foreground text-sm mb-8">We sent a 4-digit code to your email</p>
        <div className="flex gap-3 justify-center mb-8">
          {otp.map((d, i) => (
            <Input
              key={i}
              className="w-14 h-14 text-center text-2xl font-heading font-bold"
              maxLength={1}
              value={d}
              onChange={(e) => {
                const next = [...otp];
                next[i] = e.target.value;
                setOtp(next);
              }}
            />
          ))}
        </div>
        <Button
          className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-12"
          onClick={verifyOtp}
        >
          Verify
        </Button>
        <p className="text-center text-xs text-muted-foreground mt-4">
          Didn't receive? <button className="text-accent font-medium">Resend in 60s</button>
        </p>
        <p className="text-center text-[10px] text-muted-foreground mt-2">OTP expires in 5 minutes · Max 3 attempts</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] max-w-md mx-auto bg-background border-x items-center justify-center p-8 text-center">
      <div className="w-20 h-20 rounded-2xl bg-accent/10 flex items-center justify-center mb-6">
        <Shield className="w-10 h-10 text-accent" />
      </div>
      <h2 className="font-heading text-2xl font-bold mb-2">Your Alias</h2>
      <p className="text-muted-foreground text-sm mb-6">
        For your privacy, support agents will only see your alias — never your real name.
      </p>
      <div className="bg-muted rounded-xl px-6 py-4 mb-6 w-full">
        <p className="font-heading text-2xl font-bold tracking-wider">A7X3KP</p>
      </div>
      <p className="text-[11px] text-muted-foreground mb-8 leading-relaxed">
        This alias is used across all support interactions.
      </p>
      <Button
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90 h-12"
        onClick={() => navigate("/customer")}
      >
        Continue to Home
      </Button>
    </div>
  );
}
