import { useEffect, useState } from "react";
import { BottomSheet } from "@/components/customer/sell/SellParts";
import { Field, InfoCard, v2Primary, v2Ghost } from "@/components/customer/v2/V2Kit";
import { profileCodeValid, profileError, type CustomerProfileV2 } from "@/lib/customerProfileV2";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function EditProfileV2({ profile, onSave, onClose }: {
  profile: CustomerProfileV2; onSave: (profile: CustomerProfileV2) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(profile);
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setSeconds(seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds]);
  const update = (key: keyof CustomerProfileV2, value: string) => { setDraft(p => ({ ...p, [key]: value })); setError(""); };
  return <BottomSheet label={verifying ? "Confirm profile changes" : "Edit profile"} onClose={onClose}>
    <h2 className="text-2xl font-bold">{verifying ? "Confirm profile changes" : "Edit profile"}</h2>
    <p className="mt-2 text-sm leading-5 text-muted-foreground">{verifying ? `Enter the 6-digit email code for ${profile.email} to save your changes.` : "Keep your contact details up to date. Your alias stays the same."}</p>
    <form className="mt-5 space-y-4" onSubmit={e => {
      e.preventDefault();
      if (!verifying) {
        const issue = profileError(draft);
        if (issue) return setError(issue);
        setVerifying(true); setSeconds(60); setCode(""); setError("");
      } else {
        if (!profileCodeValid(code)) return setError("Invalid code. Use 123456 for this preview.");
        onSave({ name: draft.name.trim(), email: draft.email.trim(), whatsapp: draft.whatsapp.trim() });
      }
    }}>
      {!verifying ? <>
        <Field label="Name" id="v2-profile-name" autoComplete="name" value={draft.name} onChange={e => update("name", e.target.value)} />
        <Field label="Email address" id="v2-profile-email" type="email" autoComplete="email" value={draft.email} onChange={e => update("email", e.target.value)} />
        <Field label="WhatsApp number" id="v2-profile-whatsapp" type="tel" autoComplete="tel" placeholder="+234 800 000 0000" value={draft.whatsapp} onChange={e => update("whatsapp", e.target.value)} helper="Optional · include your country code so agents can reach you." />
        <InfoCard title="Email confirmation">Confirm changes with a code to your current email before saving.</InfoCard>
      </> : <>
        <InfoCard title="Preview verification">No email is sent in this prototype. Enter 123456 to try confirmation.</InfoCard>
        <div>
          <label htmlFor="v2-profile-code" className="mb-2 block text-sm font-bold text-muted-foreground">Email verification code</label>
          <InputOTP id="v2-profile-code" maxLength={6} pattern="^[0-9]*$" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={value => { setCode(value.replace(/\D/g, "").slice(0, 6)); setError(""); }} aria-invalid={!!error} aria-describedby={error ? "v2-profile-code-error" : undefined} containerClassName="w-full">
            <InputOTPGroup className="w-full justify-between gap-2">
              {Array.from({ length: 6 }, (_, i) => <InputOTPSlot key={i} index={i} className="h-14 min-w-0 flex-1 rounded-xl border bg-card text-xl font-bold first:rounded-xl last:rounded-xl" />)}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <button type="button" disabled={seconds > 0} className="text-sm font-semibold text-primary disabled:text-muted-foreground" onClick={() => { setSeconds(60); setCode(""); setError(""); }}>{seconds ? `Resend code in ${seconds}s` : "Resend code"}</button>
      </>}
      {error && <p id="v2-profile-code-error" role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" className={v2Primary} disabled={verifying && code.length !== 6}>{verifying ? "Confirm & save" : "Continue"}</button>
      <button type="button" className={v2Ghost} onClick={() => verifying ? (setVerifying(false), setError("")) : onClose()}>{verifying ? "Back to edit" : "Cancel"}</button>
    </form>
  </BottomSheet>;
}