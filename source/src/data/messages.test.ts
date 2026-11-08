import { describe, expect, it } from "vitest";
import { changeUpdates } from "./change";
import { changeRecipients, templateMessage, validateMessages, type ChangeRecord } from "./messages";
import { dependencies, people, printingDelay, tasks, vendors as fixtureVendors } from "./wedding";
import type { Vendor } from "./types";
// Real vendor records carry structured contact fields (as loadPlan maps them).
const vendors: Vendor[] = fixtureVendors.map((v) => ({ ...v, contactName: v.contact.split("·")[0]!.trim(), email: v.id === "press" ? "imran@press.example" : "" }));

// The approved printing change (digital-priority), as the audit entry records it.
const { updates } = changeUpdates(tasks, dependencies, "printing", 7, printingDelay.options[1]!.adjustments);
const change: ChangeRecord = {
  version: 2, taskKey: "printing", taskTitle: "Invitation Printing", from: "2026-12-10", to: "2026-12-17", delayDays: 7,
  optionTitle: "Send digital invitations to priority guests",
  tasks: updates.map((u) => ({ key: u.key, dueBefore: tasks.find((t) => t.id === u.key)!.due, dueAfter: u.due, deadlineAfter: u.deadline })),
};

describe("follow-up recipients", () => {
  const recipients = changeRecipients(change, tasks, people, vendors);
  it("tells the printing vendor and the owners of moved tasks, not the couple themselves", () => {
    expect(recipients.map((r) => r.key)).toEqual(["vendor:press", "arjun"]); // digital-priority moves printing (Priya) + dispatch (Arjun)
    expect(recipients[0]).toMatchObject({ kind: "vendor", name: "Imran Khan, Kalamkari Press", email: "imran@press.example" });
    expect(recipients[1]?.tasks.map((t) => t.key)).toEqual(["dispatch"]);
  });
  it("builds an accurate standard message from saved dates only", () => {
    const m = templateMessage(recipients[1]!, change, "Priya & Rahul");
    expect(m.subject).toBe("Schedule update: Invitation Printing for Priya & Rahul");
    expect(m.body).toContain("Invitation Dispatch: now due 22 Dec (was 15 Dec), latest safe finish 24 Dec");
    expect(m.body).toContain("we're going with: Send digital invitations to priority guests");
  });
});

describe("AI follow-up validation", () => {
  const recipients = changeRecipients(change, tasks, people, vendors);
  it("keeps drafts for real recipients with grounded numbers only", () => {
    const out = validateMessages({ messages: [
      { recipientKey: "arjun", subject: "Dispatch now from 22 Dec", body: "Hi Arjun, printing slipped a week, so dispatch moves to 22 Dec. Could you line up the courier for then?" },
      { recipientKey: "vendor:press", subject: "Revised printing date", body: "Hi Imran, we can take delivery on 17 Dec. We'll pay a 25000 rush fee for this, thanks." },
      { recipientKey: "stranger", subject: "Hello there", body: "This person is not affected by the change at all, so it is dropped." },
    ] }, recipients, change);
    expect(Object.keys(out)).toEqual(["arjun"]);
  });
});
