import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { addDays, format, parseISO } from "date-fns";
import { Check, Loader2, Mail, Plus, Sparkles, Trash2, UserRound, Users } from "lucide-react";
import { DatePicker } from "@/components/wedflow/DatePicker";
import { NumberSlider } from "@/components/wedflow/NumberSlider";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MinimalHeader } from "@/components/wedflow/MinimalHeader";
import { events as seededEvents, wedding } from "@/data/wedding";
import { daysBetween } from "@/data/engine";
import { homeFor } from "@/lib/access";
import { getSessionContext } from "@/lib/auth.functions";
import { createWedding } from "@/lib/plan.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your wedding — Bandhan AI" },
      { name: "description", content: "Tell Bandhan AI about your wedding date, city, events, budget and stakeholders to generate a personalised plan." },
      { property: "og:title", content: "Set up your wedding — Bandhan AI" },
      { property: "og:description", content: "Answer a few questions and get an AI-generated, dependency-aware wedding plan." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // Creating a wedding needs a real account; people who already have one go to it.
  beforeLoad: async () => {
    const auth = await getSessionContext();
    if (!auth) throw redirect({ to: "/login", search: { mode: "signup" } });
    if (auth.membership) throw redirect({ to: homeFor(auth.membership.role) });
    return { auth };
  },
  component: Onboarding,
});

// Event dates follow the wedding date with the seed's offsets (e.g. Haldi 3 days before).
const eventDate = (weddingDate: string, seedDate: string) =>
  format(addDays(parseISO(weddingDate), daysBetween(wedding.weddingDate, seedDate)), "yyyy-MM-dd");

const steps = ["Couple", "Date & city", "Guests & budget", "Events", "Planning mode", "Stakeholders"];

function Field({ label, ...props }: { label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input className="h-11 bg-card" {...props} />
    </div>
  );
}

function Onboarding() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState(wedding.planningMode);
  const [selectedEvents, setSelectedEvents] = useState(seededEvents.map((e) => e.id));
  const [generating, setGenerating] = useState(false);
  const [date, setDate] = useState(wedding.weddingDate);
  const [guests, setGuests] = useState(wedding.guestCount);
  const [budgetAmt, setBudgetAmt] = useState(3200000);
  const { auth } = Route.useRouteContext();
  const [partnerA, setPartnerA] = useState(auth.fullName);
  const [partnerB, setPartnerB] = useState("");
  const [city, setCity] = useState("");
  const [hasPlanner, setHasPlanner] = useState(false);
  const [error, setError] = useState("");
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([]);
  const navigate = useNavigate();
  const last = step === steps.length - 1;
  const plannerName = stakeholders.find((p) => /planner/i.test(p.relation) && p.name.trim())?.name.trim();

  const generate = async () => {
    setError("");
    setGenerating(true);
    const res = await createWedding({
      data: {
        partnerA, partnerB, city, weddingDate: date, guestCount: guests, budgetInr: budgetAmt,
        eventKeys: selectedEvents, planningMode: mode, hasPlanner,
        stakeholders: stakeholders.filter((p) => p.name.trim() || p.email.trim()).map(({ name, relation, email }) => ({ name, relation, email })),
      },
    });
    if (!res.ok) {
      setGenerating(false);
      return setError(res.error);
    }
    navigate({ to: "/plan/review" });
  };

  return (
    <div className="min-h-screen bg-gradient-ivory">
      <MinimalHeader right={<span className="text-sm text-muted-foreground">Step {step + 1} of {steps.length}</span>} />
      <main className="mx-auto max-w-3xl px-5 py-10">
        <ol className="mb-10 flex flex-wrap gap-2">
          {steps.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => setStep(i)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                  i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "border-gold/50 bg-gold/10 text-wine-deep" : "bg-card text-muted-foreground",
                )}
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-background/20 text-[11px]">{i < step ? <Check className="h-3 w-3" /> : i + 1}</span>
                {s}
              </button>
            </li>
          ))}
        </ol>

        <div className="rounded-3xl border bg-card p-6 shadow-soft md:p-10">
          {step === 0 && (
            <Section title="Who's getting married?" sub="Inclusive for couples of any gender.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Partner 1" value={partnerA} onChange={(e) => setPartnerA(e.target.value)} placeholder="e.g. Priya Sharma" maxLength={100} />
                <Field label="Partner 2" value={partnerB} onChange={(e) => setPartnerB(e.target.value)} placeholder="e.g. Rahul Mehta" maxLength={100} />
              </div>
            </Section>
          )}
          {step === 1 && (
            <Section title="When and where?">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5"><Label>Wedding date</Label><DatePicker value={date} onChange={setDate} /></div>
                <Field label="City" value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Jaipur" maxLength={100} />
              </div>
            </Section>
          )}
          {step === 2 && (
            <Section title="Guests and budget" sub="Rough numbers are fine; you can refine later.">
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberSlider label="Expected guests" value={guests} onChange={setGuests} min={10} max={1500} step={10} />
                <NumberSlider label="Total budget" prefix="₹" value={budgetAmt} onChange={setBudgetAmt} min={100000} max={50000000} step={100000} showInr />
              </div>
            </Section>
          )}
          {step === 3 && (
            <Section title="Which events are you hosting?">
              <div className="grid gap-3 sm:grid-cols-2">
                {seededEvents.map((e) => {
                  const on = selectedEvents.includes(e.id);
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setSelectedEvents((s) => (on ? s.filter((x) => x !== e.id) : [...s, e.id]))}
                      className={cn("flex items-center justify-between rounded-2xl border p-4 text-left transition", on ? "border-primary bg-accent/50" : "bg-card")}
                    >
                      <div>
                        <p className="font-serif text-xl font-semibold">{e.name}</p>
                        <p className="text-xs text-muted-foreground">{parseISO(eventDate(date, e.date)).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {e.timeOfDay}</p>
                      </div>
                      <span className={cn("flex h-6 w-6 items-center justify-center rounded-full border", on && "border-primary bg-primary text-primary-foreground")}>{on && <Check className="h-3.5 w-3.5" />}</span>
                    </button>
                  );
                })}
              </div>
            </Section>
          )}
          {step === 4 && (
            <Section title="How are you planning?">
              <div className="grid gap-3 sm:grid-cols-2">
                {(["DIY / Family-led", "Professional Planner"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setMode(m)} className={cn("rounded-2xl border p-5 text-left transition", mode === m ? "border-primary bg-accent/50" : "bg-card")}>
                    <p className="font-serif text-xl font-semibold">{m}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{m === "DIY / Family-led" ? "You and your family own most tasks. A planner can still be attached for approvals." : "A planner proposes changes; you approve them."}</p>
                  </button>
                ))}
              </div>
              <label className="mt-4 flex items-center gap-2 text-sm"><input type="checkbox" checked={hasPlanner} onChange={(e) => setHasPlanner(e.target.checked)} className="accent-[var(--primary)]" /> Attach a planner for approvals{plannerName ? ` (${plannerName})` : ""}</label>
            </Section>
          )}
          {step === 5 && (
            <Section title="Key stakeholders" sub="They'll be able to see and own their tasks. Optional.">
              <StakeholderEditor list={stakeholders} setList={setStakeholders} />
            </Section>
          )}

          {error && <p role="alert" className="mt-6 text-sm text-destructive">{error}</p>}
          <div className="mt-10 flex items-center justify-between gap-3 border-t pt-6">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>Back</Button>
            <div className="flex gap-2">
              {step >= 4 && !last && <Button variant="ghost" onClick={() => setStep((s) => s + 1)}>Skip</Button>}
              {last ? (
                <Button size="lg" className="rounded-full" onClick={generate} disabled={generating}>
                  {generating ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Generating your plan…</> : <><Sparkles className="mr-2 h-4 w-4" />Generate My Wedding Plan</>}
                </Button>
              ) : (
                <Button size="lg" className="rounded-full" onClick={() => setStep((s) => s + 1)}>Continue</Button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-3xl font-semibold md:text-4xl">{title}</h1>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

type Stakeholder = { id: string; name: string; relation: string; email: string };
const relations = ["Mother", "Father", "Sibling", "Cousin", "Friend", "Planner"];

function StakeholderEditor({ list, setList }: { list: Stakeholder[]; setList: (fn: (l: Stakeholder[]) => Stakeholder[]) => void }) {
  const update = (id: string, patch: Partial<Stakeholder>) => setList((l) => l.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const add = () => setList((l) => [...l, { id: `new-${Date.now()}`, name: "", relation: "", email: "" }]);
  return (
    <div className="space-y-4">
      {list.map((p, i) => {
        const initials = p.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        return (
          <div key={p.id} className="group rounded-2xl border bg-background/60 p-5 transition hover:border-primary/40 hover:shadow-soft">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-wine font-semibold text-primary-foreground">{initials || <UserRound className="h-4 w-4" />}</span>
              <div className="flex-1">
                <p className="font-semibold leading-tight">{p.name || `Person ${i + 1}`}</p>
                <p className="text-xs text-muted-foreground">{p.relation || "Relation not set"}</p>
              </div>
              <button type="button" aria-label="Remove person" onClick={() => setList((l) => l.filter((x) => x.id !== p.id))} className="rounded-full p-2 text-muted-foreground hover:bg-conflict-soft hover:text-conflict">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 text-gold" />Full name</Label>
                <Input value={p.name} placeholder="e.g. Sunita Sharma" onChange={(e) => update(p.id, { name: e.target.value })} className="h-11 bg-card" />
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-gold" />Email (for task updates)</Label>
                <Input type="email" value={p.email} placeholder="name@example.com" onChange={(e) => update(p.id, { email: e.target.value })} className="h-11 bg-card" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-gold" />How are they related to the couple?</Label>
                <div className="flex flex-wrap gap-2">
                  {relations.map((r) => {
                    const on = p.relation.toLowerCase().includes(r.toLowerCase());
                    return (
                      <button key={r} type="button" onClick={() => update(p.id, { relation: r })}
                        className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50")}>
                        {r}
                      </button>
                    );
                  })}
                  <Input value={p.relation} placeholder="Or type, e.g. Bride's mother" onChange={(e) => update(p.id, { relation: e.target.value })} className="h-8 w-52 rounded-full bg-card text-xs" />
                </div>
              </div>
            </div>
          </div>
        );
      })}
      <button type="button" onClick={add} className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/30 p-5 text-sm font-semibold text-primary transition hover:border-primary hover:bg-accent/40">
        <Plus className="h-4 w-4" /> Add a family member, friend or planner
      </button>
    </div>
  );
}
