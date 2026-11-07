import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { inrWords } from "@/lib/format";

/** Number input paired with a slider; both stay in sync. */
export function NumberSlider({ label, value, onChange, min, max, step, prefix, showInr }: {
  label: string; value: number; onChange: (n: number) => void; min: number; max: number; step: number; prefix?: string; showInr?: boolean;
}) {
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4">
      <Label>{label}</Label>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">{prefix}</span>}
        <Input
          inputMode="numeric"
          value={value ? value.toLocaleString("en-IN") : ""}
          onChange={(e) => onChange(Number(e.target.value.replace(/[^\d]/g, "")) || 0)}
          className={`h-11 bg-background text-lg font-semibold ${prefix ? "pl-8" : ""}`}
        />
      </div>
      {showInr && <p className="text-sm font-medium text-primary" aria-live="polite">{value ? `= ${inrWords(value)}` : "Enter an amount"}</p>}
      <Slider value={[Math.min(value, max)]} min={min} max={max} step={step} onValueChange={([v]) => onChange(v ?? min)} />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{showInr ? inrWords(min) : min.toLocaleString("en-IN")}</span>
        <span>{showInr ? inrWords(max) : `${max.toLocaleString("en-IN")}+`}</span>
      </div>
    </div>
  );
}
