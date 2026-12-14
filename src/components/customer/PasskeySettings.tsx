import { useEffect, useState } from "react";
import { Fingerprint, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dateTime";
import { getPasskeys, isPasskeySupported, registerPasskey, removePasskey, type StoredPasskey } from "@/lib/passkeys";
import { toast } from "sonner";

export default function PasskeySettings({ email }: { email: string }) {
  const [supported, setSupported] = useState(false);
  const [passkeys, setPasskeys] = useState<StoredPasskey[]>(getPasskeys);
  const [loading, setLoading] = useState(false);

  useEffect(() => { void isPasskeySupported().then(setSupported); }, []);
  if (!supported) return null;

  const addPasskey = async () => {
    setLoading(true);
    try {
      await registerPasskey(email);
      setPasskeys(getPasskeys());
      toast.success("Passkey added on this device");
    } catch {
      toast.error("Passkey setup was not completed. You can continue using email.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-card border rounded-xl p-4 space-y-3" aria-labelledby="passkey-heading">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
          <Fingerprint className="w-5 h-5 text-accent" />
        </div>
        <div className="flex-1">
          <h3 id="passkey-heading" className="text-sm font-semibold">Passkeys</h3>
          <p className="text-xs text-muted-foreground">Use Face ID, fingerprint or your device PIN</p>
        </div>
      </div>
      {passkeys.map((passkey) => (
        <div key={passkey.credentialId} className="flex items-center gap-2 border-t pt-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium">{passkey.deviceName}</p>
            <p className="text-[10px] text-muted-foreground">Added {formatDateTime(passkey.createdAt)}</p>
            {passkey.lastUsedAt && <p className="text-[10px] text-muted-foreground">Last used {formatDateTime(passkey.lastUsedAt)}</p>}
          </div>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Remove ${passkey.deviceName}`}
            onClick={() => { removePasskey(passkey.credentialId); setPasskeys(getPasskeys()); toast.success("Passkey removed"); }}
          >
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ))}
      <Button size="sm" variant="outline" className="w-full text-xs" disabled={loading} onClick={addPasskey}>
        <Plus className="w-4 h-4 mr-1" /> {loading ? "Waiting for device…" : "Add a passkey on this device"}
      </Button>
      <p className="text-[10px] text-muted-foreground">Prototype device ceremony. Production requires server verification before passkeys can protect an account.</p>
    </section>
  );
}
