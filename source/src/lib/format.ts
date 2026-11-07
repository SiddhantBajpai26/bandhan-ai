import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { DEMO_TODAY } from "@/data/wedding";

export const fmtDate = (d: string) => format(parseISO(d), "d MMM");
export const fmtDateLong = (d: string) => format(parseISO(d), "EEE, d MMM yyyy");
export const daysFromToday = (d: string) => differenceInCalendarDays(parseISO(d), parseISO(DEMO_TODAY));

export function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}
export function inrShort(n: number) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}
export const slackLabel = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)} day${Math.abs(n) === 1 ? "" : "s"}`;

/** Indian-style amount in words: 3,20,000 → "₹3.2 lakh", 1,50,00,000 → "₹1.5 crore". */
export function inrWords(n: number) {
  const trim = (x: number) => String(Number(x.toFixed(2)));
  if (n >= 1_00_00_000) return `₹${trim(n / 1_00_00_000)} crore`;
  if (n >= 1_00_000) return `₹${trim(n / 1_00_000)} lakh`;
  if (n >= 1000) return `₹${trim(n / 1000)} thousand`;
  return `₹${n}`;
}
