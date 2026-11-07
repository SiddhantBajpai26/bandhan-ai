import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, Building2, CheckCircle2, ChevronDown, CreditCard, MessageCircle, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/wedflow/status";
import { formatINR, paidPlans, saveSubscription, validateBilling, type Billing, type PaidPlanId, type PaymentMethod, type Subscription } from "@/data/checkout";

export const Route = createFileRoute("/checkout/$plan")({
  loader: ({ params }) => {
    if (!(params.plan in paidPlans)) throw notFound();
    return { plan: params.plan as PaidPlanId };
  },
  head: () => ({
    meta: [
      { title: "Checkout (test mode) — Bandhan AI" },
      { name: "description", content: "Sample Bandhan AI checkout in permanent test mode. No payment is processed." },
      { property: "og:title", content: "Bandhan AI Checkout — Test mode" },
      { property: "og:description", content: "A sample Indian checkout with UPI, card, net banking and wallet. No money is taken." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Checkout,
});

const STATES = ["Andhra Pradesh","Assam","Bihar","Delhi","Goa","Gujarat","Haryana","Karnataka","Kerala","Madhya Pradesh","Maharashtra","Punjab","Rajasthan","Tamil Nadu","Telangana","Uttar Pradesh","West Bengal"];
// Simple brand-coloured badges (not official logo files) so the panel reads like a real Indian checkout.
const MARKS: Record<string, { name: string; short: string; bg: string; fg: string }> = {
  gpay: { name: "GPay", short: "G", bg: "#ffffff", fg: "#4285F4" },
  phonepe: { name: "PhonePe", short: "पे", bg: "#5F259F", fg: "#ffffff" },
  paytm: { name: "Paytm", short: "P", bg: "#00BAF2", fg: "#ffffff" },
  visa: { name: "Visa", short: "VISA", bg: "#1A1F71", fg: "#ffffff" },
  mastercard: { name: "Mastercard", short: "MC", bg: "#EB001B", fg: "#F79E1B" },
  rupay: { name: "RuPay", short: "Ru", bg: "#ffffff", fg: "#097A44" },
  sbi: { name: "SBI", short: "SBI", bg: "#22409A", fg: "#ffffff" },
  hdfc: { name: "HDFC", short: "H", bg: "#004C8F", fg: "#ED232A" },
  icici: { name: "ICICI", short: "i", bg: "#F58220", fg: "#ffffff" },
  axis: { name: "Axis", short: "A", bg: "#97144D", fg: "#ffffff" },
  kotak: { name: "Kotak", short: "K", bg: "#ED1C24", fg: "#ffffff" },
  bob: { name: "BOB", short: "B", bg: "#F26522", fg: "#ffffff" },
  amazonpay: { name: "Amazon Pay", short: "a", bg: "#232F3E", fg: "#FF9900" },
  mobikwik: { name: "MobiKwik", short: "M", bg: "#1E73BE", fg: "#ffffff" },
};
function Mark({ id }: { id: string }) {
  const m = MARKS[id];
  if (!m) return null;
  return <span title={m.name} style={{ background: m.bg, color: m.fg }} className="inline-flex h-6 min-w-6 items-center justify-center rounded-full border border-border px-1 text-[9px] font-extrabold leading-none">{m.short}</span>;
}
const BANKS = ["sbi","hdfc","icici","axis","kotak","bob"];
const WALLETS = ["paytm","phonepe","amazonpay","mobikwik"];
const METHODS: { id: PaymentMethod; label: string; icon: typeof Wallet; marks: string[] }[] = [
  { id: "upi", label: "UPI", icon: Smartphone, marks: ["gpay","phonepe","paytm"] },
  { id: "card", label: "Cards", icon: CreditCard, marks: ["visa","mastercard","rupay"] },
  { id: "netbanking", label: "Netbanking", icon: Building2, marks: ["sbi","icici","kotak"] },
  { id: "wallet", label: "Wallet", icon: Wallet, marks: ["phonepe","amazonpay","mobikwik"] },
];
const empty: Billing = { fullName: "", email: "", phone: "", address: "", city: "", state: "", pin: "" };

function TestBanner() {
  return (
    <div role="alert" className="flex items-center justify-center gap-2 bg-gold px-4 py-2 text-center text-sm font-semibold text-gold-foreground">
      <AlertTriangle className="h-4 w-4" /> TEST MODE — no payment is processed
    </div>
  );
}

function Checkout() {
  const { plan } = Route.useLoaderData();
  const p = paidPlans[plan];
  const [b, setB] = useState<Billing>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Billing, string>>>({});
  const [method, setMethod] = useState<PaymentMethod>("upi");
  const [upi, setUpi] = useState("");
  const [upiOk, setUpiOk] = useState(false);
  const [bank, setBank] = useState(BANKS[0]);
  const [wallet, setWallet] = useState(WALLETS[0]);
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<Subscription | null>(null);

  const set = (k: keyof Billing) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setB({ ...b, [k]: e.target.value });
  const canPay = method === "upi" ? upiOk : method !== "card";

  const pay = () => {
    const e = validateBilling(b);
    setErrors(e);
    if (Object.keys(e).length || !canPay) return;
    setPaying(true);
    setTimeout(() => { setReceipt(saveSubscription({ plan, amount: p.amount, method, billing: b })); setPaying(false); }, 900);
  };

  const field = (k: keyof Billing, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={k}>{label}</Label>
      <Input id={k} value={b[k]} onChange={set(k)} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <p className="text-xs text-destructive">{errors[k]}</p>}
    </div>
  );

  if (receipt) {
    const msg = encodeURIComponent(`Bandhan AI receipt ${receipt.id}: ${p.name} plan, ${formatINR(receipt.amount)} (TEST MODE, no money charged).`);
    return (
      <div className="min-h-screen bg-background">
        <TestBanner />
        <div className="mx-auto max-w-lg px-5 py-16">
          <div className="rounded-3xl border bg-card p-8 text-center shadow-elegant">
            <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
            <h1 className="mt-4 font-serif text-3xl font-semibold">Payment successful</h1>
            <p className="mt-1 text-sm text-muted-foreground">Test payment only. No money was charged.</p>
            <dl className="mt-6 space-y-2 rounded-2xl bg-muted/50 p-5 text-left text-sm">
              {[["Receipt", receipt.id], ["Plan", `${p.name} · ${p.sub}`], ["Amount", formatINR(receipt.amount)], ["Paid via", receipt.method.toUpperCase()], ["Billed to", `${receipt.billing.fullName}, ${receipt.billing.city}`], ["Status", "test_paid"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
            <div className="mt-6 flex flex-col gap-3">
              <Button asChild variant="outline" className="rounded-full">
                <a href={`https://wa.me/91${receipt.billing.phone.replace(/\D/g, "").slice(-10)}?text=${msg}`} target="_blank" rel="noreferrer"><MessageCircle className="mr-1 h-4 w-4" />Send receipt on WhatsApp</a>
              </Button>
              <Button asChild className="rounded-full"><Link to="/dashboard">Go to my wedding</Link></Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TestBanner />
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link to="/"><Logo /></Link>
          <Link to="/pricing" className="text-sm text-muted-foreground hover:text-primary">← Back to pricing</Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">
        <h1 className="font-serif text-3xl font-semibold md:text-4xl">Checkout</h1>
        <p className="mt-1 text-muted-foreground">Bandhan AI {p.name} · {formatINR(p.amount)} {p.sub}</p>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <section className="rounded-3xl border bg-card p-6 shadow-soft md:p-8">
            <h2 className="font-serif text-xl font-semibold">Billing details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">{field("fullName", "Full name", { placeholder: "Priya Sharma" })}</div>
              {field("email", "Email", { type: "email", placeholder: "priya@example.com" })}
              {field("phone", "Mobile number", { inputMode: "tel", placeholder: "98765 43210" })}
              <div className="sm:col-span-2">{field("address", "Address", { placeholder: "House no., street, area" })}</div>
              {field("city", "City", { placeholder: "Jaipur" })}
              <div className="space-y-1.5">
                <Label htmlFor="state">State</Label>
                <select id="state" value={b.state} onChange={set("state")} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option value="">Choose state</option>
                  {STATES.map((s) => <option key={s}>{s}</option>)}
                </select>
                {errors.state && <p className="text-xs text-destructive">{errors.state}</p>}
              </div>
              {field("pin", "PIN code", { inputMode: "numeric", maxLength: 6, placeholder: "302001" })}
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl border bg-card shadow-soft">
            <div className="bg-gradient-wine px-6 py-6 text-primary-foreground md:px-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-serif text-2xl font-semibold">Bandhan AI</p>
                  <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium"><ShieldCheck className="h-3.5 w-3.5 text-gold" />Secure test checkout</span>
                </div>
                <div className="text-right">
                  <p className="text-xs text-primary-foreground/75">Total amount</p>
                  <p className="font-serif text-3xl font-bold">{formatINR(p.amount)}</p>
                </div>
              </div>
            </div>
            <div className="p-6 md:p-8">
              <h2 className="font-serif text-xl font-semibold">Payment options</h2>
              <p className="mt-1 text-sm text-muted-foreground">All payment options</p>
              <div className="mt-4 divide-y overflow-hidden rounded-2xl border">
                {METHODS.map((m) => {
                  const open = method === m.id;
                  return (
                    <div key={m.id}>
                      <button type="button" onClick={() => setMethod(m.id)} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-4 text-left transition-colors hover:bg-muted/50">
                        <m.icon className="h-5 w-5 text-primary" />
                        <span className="font-semibold">{m.label}</span>
                        <span className="flex -space-x-1">{m.marks.map((k) => <Mark key={k} id={k} />)}</span>
                        <ChevronDown className={`ml-auto h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
                      </button>
                      {open && (
                        <div className="bg-muted/40 px-4 pb-4 pt-1">
                          {m.id === "upi" && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-3 gap-2">
                                {(["gpay","phonepe","paytm"] as const).map((k) => (
                                  <div key={k} className="flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-sm"><Mark id={k} />{MARKS[k]?.name}</div>
                                ))}
                              </div>
                              <Label htmlFor="upi">Or enter UPI ID</Label>
                              <div className="flex gap-2">
                                <Input id="upi" placeholder="priya@okhdfc" value={upi} onChange={(e) => { setUpi(e.target.value); setUpiOk(false); }} className="bg-card" />
                                <Button type="button" variant="outline" disabled={!upi.includes("@")} onClick={() => setUpiOk(true)}>Verify</Button>
                              </div>
                              {upiOk && <p className="flex items-center gap-1 text-sm text-primary"><CheckCircle2 className="h-4 w-4" />UPI ID verified</p>}
                            </div>
                          )}
                          {m.id === "card" && (
                            <div className="space-y-2">
                              <p className="rounded-xl bg-card p-3 text-sm font-medium text-muted-foreground">Card payments unavailable in test mode</p>
                              <Input disabled placeholder="Card number" />
                              <div className="grid grid-cols-2 gap-2"><Input disabled placeholder="MM / YY" /><Input disabled placeholder="CVV" /></div>
                            </div>
                          )}
                          {(m.id === "netbanking" || m.id === "wallet") && (
                            <div className="grid grid-cols-2 gap-2">
                              {(m.id === "netbanking" ? BANKS : WALLETS).map((k) => {
                                const sel = (m.id === "netbanking" ? bank : wallet) === k;
                                return (
                                  <button key={k} type="button" onClick={() => (m.id === "netbanking" ? setBank(k) : setWallet(k))} className={`flex items-center gap-3 rounded-xl border bg-card px-3 py-3 text-left text-sm font-medium transition ${sel ? "border-primary ring-2 ring-primary/30" : "hover:border-primary/50"}`}>
                                    <Mark id={k} />{MARKS[k]?.name}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 flex justify-between border-t pt-5 text-sm font-semibold"><span>Total</span><span>{formatINR(p.amount)}</span></div>
              <Button size="lg" className="mt-4 w-full rounded-full" disabled={!canPay || paying} onClick={pay}>
                {paying ? "Processing…" : `Pay ${formatINR(p.amount)}`}
              </Button>
              {method === "upi" && !upiOk && <p className="mt-2 text-center text-xs text-muted-foreground">Verify your UPI ID to continue</p>}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
