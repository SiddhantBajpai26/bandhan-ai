// Who to tell after an approved change, and the standard message when AI is unavailable. Pure, so the server,
// tests and the fallback agree. Dates always come from the engine's saved result (the audit entry).
import { format, parseISO } from "date-fns";
import { z } from "zod";
import { numbersGrounded } from "./ai-checks";
import type { ISODate, Person, Task, Vendor } from "./types";

export interface ChangeRecord {
  version: number;
  taskKey: string;
  taskTitle: string;
  from: ISODate;
  to: ISODate;
  delayDays: number;
  optionTitle: string | null;
  tasks: { key: string; dueBefore?: ISODate; dueAfter: ISODate; deadlineAfter: ISODate }[];
}
export interface RecipientTask { key: string; title: string; dueBefore: ISODate | null; dueAfter: ISODate; deadlineAfter: ISODate }
export interface Recipient { key: string; kind: "person" | "vendor"; name: string; role: string; email: string | null; tasks: RecipientTask[] }

const MAX_RECIPIENTS = 5;
const day = (d: ISODate) => format(parseISO(d), "d MMM");

/** Owners of the moved tasks (not the couple, who are sending) plus the moved task's vendor. */
export function changeRecipients(change: ChangeRecord, tasks: Task[], people: Person[], vendors: Vendor[]): Recipient[] {
  const byPerson = new Map<string, Recipient>();
  let vendor: Recipient | null = null;
  for (const u of change.tasks) {
    const t = tasks.find((x) => x.id === u.key);
    if (!t) continue;
    const item: RecipientTask = { key: t.id, title: t.title, dueBefore: u.dueBefore ?? null, dueAfter: u.dueAfter, deadlineAfter: u.deadlineAfter };
    const owner = people.find((p) => p.id === t.ownerId);
    const isCouple = owner ? owner.role === "Couple" || owner.role === "Partner" : t.ownerId === "priya" || t.ownerId === "rahul";
    if (!isCouple) {
      const r = byPerson.get(t.ownerId) ?? { key: t.ownerId, kind: "person" as const, name: owner?.name ?? t.ownerName ?? t.ownerId, role: owner?.relation || owner?.role || "", email: owner?.email || null, tasks: [] };
      r.tasks.push(item);
      byPerson.set(t.ownerId, r);
    }
    // The wedding's real vendor record: its contact person, and email so "Open in email" works.
    const v = t.id === change.taskKey ? vendors.find((x) => x.id === t.vendorId) : undefined;
    if (v) vendor = { key: `vendor:${v.id}`, kind: "vendor", name: v.contactName ? `${v.contactName}, ${v.name}` : v.name, role: v.category, email: v.email || null, tasks: [item] };
  }
  return [...(vendor ? [vendor] : []), ...byPerson.values()].slice(0, MAX_RECIPIENTS);
}

/** Plain, accurate fallback built only from saved engine dates. */
export function templateMessage(r: Recipient, change: ChangeRecord, coupleNames: string): { subject: string; body: string } {
  const moved = change.delayDays >= 0 ? `moves from ${day(change.from)} to ${day(change.to)}` : `is now earlier, ${day(change.to)} instead of ${day(change.from)}`;
  const lines = r.tasks.map((t) => `• ${t.title}: now due ${day(t.dueAfter)}${t.dueBefore && t.dueBefore !== t.dueAfter ? ` (was ${day(t.dueBefore)})` : ""}, latest safe finish ${day(t.deadlineAfter)}`);
  return {
    subject: `Schedule update: ${change.taskTitle} for ${coupleNames}`,
    body: [
      `Hi ${r.name.split(",")[0]?.split(" ")[0] ?? r.name},`,
      "",
      `We've approved a change to our wedding plan: ${change.taskTitle} ${moved}${change.optionTitle ? ` (we're going with: ${change.optionTitle})` : ""}.`,
      "",
      "What this means for you:",
      ...lines,
      "",
      "Could you confirm these dates work, or let us know straight away if anything changes?",
      "",
      `Thanks,\n${coupleNames}`,
    ].join("\n"),
  };
}

/** Numbers a follow-up may mention: the change's dates and delay, and the recipient's own new dates. */
export function messageNumbers(change: ChangeRecord, r: Recipient, extra: number[] = []): Set<number> {
  const out = new Set<number>([Math.abs(change.delayDays), ...extra]);
  const add = (d: ISODate | null) => d?.split("-").map(Number).forEach((n) => out.add(n));
  [change.from, change.to].forEach(add);
  r.tasks.forEach((t) => [t.dueBefore, t.dueAfter, t.deadlineAfter].forEach(add));
  return out;
}

export const messagesSchema = z.object({ messages: z.array(z.object({ recipientKey: z.string(), subject: z.string(), body: z.string() })) });

/** Keep AI drafts for known recipients only, with sane lengths and only grounded numbers. */
export function validateMessages(raw: unknown, recipients: Recipient[], change: ChangeRecord, extra: number[] = []): Record<string, { subject: string; body: string }> {
  const parsed = messagesSchema.safeParse(raw);
  if (!parsed.success) return {};
  const out: Record<string, { subject: string; body: string }> = {};
  for (const m of parsed.data.messages) {
    const r = recipients.find((x) => x.key === m.recipientKey);
    if (!r || out[r.key]) continue;
    const subject = m.subject.replace(/\s+/g, " ").trim();
    const body = m.body.trim();
    if (subject.length < 5 || subject.length > 150 || body.length < 40 || body.length > 2500) continue;
    const allowed = messageNumbers(change, r, extra);
    if (!numbersGrounded(subject, allowed) || !numbersGrounded(body, allowed)) continue;
    out[r.key] = { subject, body };
  }
  return out;
}
