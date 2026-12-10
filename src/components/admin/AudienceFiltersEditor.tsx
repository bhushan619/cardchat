import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  AUDIENCE_FILTER_META, AudienceFilter, AudienceFilterKey, AudienceFilters, emptyAudienceFilters,
} from "@/lib/audienceFilters";

interface Props { value?: AudienceFilters; onChange: (v: AudienceFilters) => void }

const num = (s: string) => (s === "" ? 0 : Number(s));

export function AudienceFiltersEditor({ value, onChange }: Props) {
  const filters = value ?? emptyAudienceFilters();
  const update = (k: AudienceFilterKey, patch: Partial<AudienceFilter>) =>
    onChange({ ...filters, [k]: { ...filters[k], ...patch } });

  return (
    <div className="space-y-2">
      {(Object.keys(AUDIENCE_FILTER_META) as AudienceFilterKey[]).map((k) => {
        const f = filters[k];
        const meta = AUDIENCE_FILTER_META[k];
        return (
          <div key={k} className="rounded-lg border p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">{meta.label}</p>
                <p className="text-xs text-muted-foreground">{meta.help}</p>
              </div>
              <Switch aria-label={`Filter by ${meta.label}`} checked={f.enabled} onCheckedChange={(enabled) => update(k, { enabled })} />
            </div>
            {f.enabled && (
              <div className="flex flex-wrap items-center gap-3">
                <RadioGroup value={f.mode} onValueChange={(m) => update(k, { mode: m as AudienceFilter["mode"] })} className="flex gap-3" aria-label={`${meta.label} selection`}>
                  <label className="flex items-center gap-1.5 text-sm"><RadioGroupItem value="single" /> Single value</label>
                  <label className="flex items-center gap-1.5 text-sm"><RadioGroupItem value="range" /> Range</label>
                </RadioGroup>
                {f.mode === "single" ? (
                  <div className="flex items-center gap-1.5">
                    <Input type="number" min={0} className="h-8 w-24" aria-label={`${meta.label} value`} value={f.value} onChange={(e) => update(k, { value: num(e.target.value) })} />
                    <span className="text-xs text-muted-foreground">{meta.unit}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <Input type="number" min={0} className="h-8 w-24" aria-label={`${meta.label} from`} value={f.from} onChange={(e) => update(k, { from: num(e.target.value) })} />
                    <span className="text-xs">–</span>
                    <Input type="number" min={0} className="h-8 w-24" aria-label={`${meta.label} to`} value={f.to} onChange={(e) => update(k, { to: num(e.target.value) })} />
                    <span className="text-xs text-muted-foreground">{meta.unit}</span>
                  </div>
                )}
              </div>
            )}
            {f.enabled && (
              <p className="text-xs text-muted-foreground">
                {f.mode === "single"
                  ? `Targets customers with at least ${f.value} but less than ${f.value + 1} ${meta.unit}.`
                  : `Targets customers from ${f.from} up to less than ${f.to + 1} ${meta.unit}.`}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
