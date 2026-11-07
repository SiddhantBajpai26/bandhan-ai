/** Wedding facts for India. Source: biodataplus.in/blog/marriage-statistics-india */
const stats = [
  { value: "1 crore", label: "weddings happen in India every year" },
  { value: "30,000", label: "weddings take place every single day" },
  { value: "48 lakh", label: "ceremonies in just 35 days of the 2024 peak season" },
  { value: "$130B", label: "size of India's wedding industry" },
  { value: "85%", label: "of marriages still involve family in key decisions" },
  { value: "96–98%", label: "of Indians marry at some point in their lives" },
];

export function WeddingStats() {
  return (
    <section className="bg-muted/60 py-12">
      <div className="mx-auto max-w-7xl px-5">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Did you know?</p>
        <h2 className="mt-2 max-w-2xl font-serif text-3xl font-extrabold tracking-tight md:text-5xl">
          Indian weddings, by the numbers
        </h2>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label} className="bg-card p-8 transition hover:bg-secondary/60">
              <p className="font-serif text-4xl font-extrabold tracking-tight text-primary md:text-5xl">{s.value}</p>
              <p className="mt-3 text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          Source:{" "}
          <a href="https://www.biodataplus.in/blog/marriage-statistics-india" target="_blank" rel="noreferrer" className="underline underline-offset-2">
            BiodataPlus, India Marriage Statistics
          </a>
        </p>
      </div>
    </section>
  );
}
