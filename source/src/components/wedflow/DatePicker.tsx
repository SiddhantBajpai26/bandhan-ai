import { format, parseISO } from "date-fns";
import { CalendarHeart, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Friendly date picker. Value is an ISO yyyy-mm-dd string. */
export function DatePicker({ value, onChange, className, placeholder = "Pick a date" }: { value?: string; onChange: (iso: string) => void; className?: string; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const date = value ? parseISO(value) : undefined;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "group flex h-12 w-full items-center gap-3 rounded-xl border bg-card px-3 text-left shadow-soft transition hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            className,
          )}
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-primary"><CalendarHeart className="h-4 w-4" /></span>
          <span className="flex-1">
            {date ? (
              <>
                <span className="block text-sm font-semibold leading-tight">{format(date, "EEEE, d MMMM yyyy")}</span>
              </>
            ) : <span className="text-sm text-muted-foreground">{placeholder}</span>}
          </span>
          <ChevronDown className="h-4 w-4 text-muted-foreground transition group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden rounded-2xl border p-0 shadow-elegant" align="start">
        <div className="bg-gradient-wine px-4 py-3 text-primary-foreground">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-gold">Selected</p>
          <p className="font-serif text-2xl font-semibold">{date ? format(date, "d MMM yyyy") : "—"}</p>
        </div>
        <Calendar
          mode="single"
          selected={date}
          defaultMonth={date ?? new Date()}
          captionLayout="dropdown"
          startMonth={new Date(2025, 0)}
          endMonth={new Date(2030, 11)}
          onSelect={(d) => { if (d) { onChange(format(d, "yyyy-MM-dd")); setOpen(false); } }}
          className="pointer-events-auto p-3 [--cell-size:2.4rem]"
          classNames={{
            day_button: "rounded-full",
          }}
        />
        <div className="flex gap-2 border-t px-3 py-2">
          {[["Today", 0], ["+1 week", 7], ["+1 month", 30]].map(([l, n]) => (
            <button key={l} type="button" className="rounded-full border px-3 py-1 text-xs font-medium hover:border-primary hover:text-primary"
              onClick={() => { const d = new Date(); d.setDate(d.getDate() + (n as number)); onChange(format(d, "yyyy-MM-dd")); setOpen(false); }}>
              {l}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
