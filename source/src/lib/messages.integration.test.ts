// @vitest-environment node
// Follow-up messages after an approved change (PRD FR-14), against live Supabase with an injected model.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fixtureWedding, liveEnabled, liveHarness, type Session } from "@/test/live";
import type { ModelCall } from "./ai.server";
import { loadAuthContext } from "./auth.server";
import { decideMessage, editMessage, ensureChangeMessages } from "./messages.server";
import { approveTaskChange } from "./plan.server";

const fake = (reply: Awaited<ReturnType<ModelCall>>) => {
  const calls: unknown[] = [];
  const call: ModelCall = async (req) => { calls.push(req); return reply; };
  return { call, calls };
};

describe.skipIf(!liveEnabled)("follow-up messages (live Supabase, injected model)", () => {
  const h = liveHarness("msg");
  const weddingIds: string[] = [];
  let couple: Session, planner: Session, family: Session;
  let w = "";
  let version = 0;
  const auth = async (s: Session) => (await loadAuthContext(s.client))!;

  beforeAll(async () => {
    const ids = { couple: await h.createUser("couple"), planner: await h.createUser("planner"), family: await h.createUser("family") };
    w = await fixtureWedding(h, [
      { userId: ids.couple, role: "Couple", personKey: "priya" },
      { userId: ids.planner, role: "Planner", personKey: "meera" },
      { userId: ids.family, role: "Family", personKey: "sunita" },
    ]);
    weddingIds.push(w);
    [couple, planner, family] = await Promise.all([h.signIn("couple"), h.signIn("planner"), h.signIn("family")]);
    // Approve printing +7 with "move RSVP": moves printing (couple), dispatch (arjun), rsvp (sunita), catering (meera), payment (rahul).
    const r = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "printing", newDate: "2026-12-17", optionId: "move-rsvp", expectedVersion: 1 });
    if (!r.ok) throw new Error(r.error);
    version = r.scheduleVersion;
  }, 90_000);
  afterAll(() => h.cleanup(weddingIds));

  it("only the couple can open, edit or approve follow-ups", async () => {
    const f = fake({ ok: true, json: { messages: [] } });
    expect(await ensureChangeMessages(h.admin, planner.client, await auth(planner), version, { call: f.call })).toBeNull();
    expect(await ensureChangeMessages(h.admin, family.client, await auth(family), version, { call: f.call })).toBeNull();
    expect(f.calls).toHaveLength(0);
  });

  it("on AI failure, every affected person still gets an accurate standard message (nothing blocks)", async () => {
    const r = await ensureChangeMessages(h.admin, couple.client, await auth(couple), version, { call: fake({ ok: false, error: "rate_limited" }).call });
    expect(r?.aiError).toBe("rate_limited");
    expect(r?.drafts.map((d) => d.recipient_key).sort()).toEqual(["arjun", "meera", "sunita", "vendor:press"]); // not the couple (priya/rahul)
    expect(r?.drafts.every((d) => d.source === "template" && d.status === "draft" && d.delivery_status === "not_sent")).toBe(true);
    expect(r?.drafts.find((d) => d.recipient_key === "sunita")?.body).toContain("RSVP Closure: now due 17 Jan (was 10 Jan), latest safe finish 17 Jan");
  });

  it("Rewrite with AI replaces only unedited standard drafts with validated AI text", async () => {
    const before = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), version))!;
    const sunita = before.drafts.find((d) => d.recipient_key === "sunita")!;
    expect(await editMessage(h.admin, await auth(couple), { id: sunita.id, subject: sunita.subject, body: "Our own words for Sunita, please keep these." })).toMatchObject({ ok: true });
    await h.admin.from("message_drafts").update({ updated_at: "2020-01-01T00:00:00Z" }).eq("wedding_id", w); // skip the 15s retry gap
    const f = fake({ ok: true, json: { messages: [
      { recipientKey: "arjun", subject: "Invitation dispatch moves to 22 Dec", body: "Hi Arjun, printing is now ready on 17 Dec, so dispatch moves to 22 Dec. Could you confirm the courier for then?" },
      { recipientKey: "sunita", subject: "RSVP closure update", body: "Hi Sunita, AI text that must NOT replace the couple's own edit for you." },
      { recipientKey: "vendor:press", subject: "Revised date", body: "Hi Imran, confirming 17 Dec, and we'll add a 20000 rupee bonus for the trouble." },
    ] } });
    const r = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), version, { retryAi: true, call: f.call }))!;
    const get = (k: string) => r.drafts.find((d) => d.recipient_key === k)!;
    expect(get("arjun")).toMatchObject({ source: "ai", subject: "Invitation dispatch moves to 22 Dec" });
    expect(get("sunita")).toMatchObject({ source: "template", edited: true, body: "Our own words for Sunita, please keep these." });
    expect(get("vendor:press").source).toBe("template"); // ungrounded "20000" rejected, standard message kept
    expect(f.calls).toHaveLength(1);
  });

  it("approval records consent, says not sent, and locks the text; the audit says delivered: false", async () => {
    const r = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), version))!;
    const arjun = r.drafts.find((d) => d.recipient_key === "arjun")!;
    expect(await decideMessage(h.admin, await auth(planner), { id: arjun.id, decision: "approved" })).toMatchObject({ ok: false });
    expect(await decideMessage(h.admin, await auth(couple), { id: arjun.id, decision: "approved" })).toMatchObject({ ok: true });
    const { data } = await h.admin.from("message_drafts").select("status, delivery_status, approved_by").eq("id", arjun.id).single();
    expect(data).toMatchObject({ status: "approved", delivery_status: "not_sent" });
    expect(await editMessage(h.admin, await auth(couple), { id: arjun.id, subject: "x", body: "changed after approval" })).toMatchObject({ ok: false });
    const audit = await h.admin.from("audit_events").select("action, details").eq("wedding_id", w).eq("action", "message_approved").single();
    expect(audit.data?.details).toMatchObject({ changeVersion: version, delivered: false });
  });

  // Real model, opt-in: RUN_AI_LIVE=1 (one free-tier call).
  it.skipIf(process.env["RUN_AI_LIVE"] !== "1")("real Gemini drafts grounded follow-ups", async () => {
    process.env["GEMINI_API_KEY"] ||= (await import("vite")).loadEnv("development", process.cwd(), "")["GEMINI_API_KEY"];
    const current = (await h.admin.from("weddings").select("schedule_version").eq("id", w).single()).data!.schedule_version;
    const v = await approveTaskChange(h.admin, couple.client, await auth(couple), { taskKey: "rsvp", newDate: "2027-01-22", optionId: null, expectedVersion: current });
    if (!v.ok) throw new Error(v.error);
    const r = (await ensureChangeMessages(h.admin, couple.client, await auth(couple), v.scheduleVersion))!;
    if (process.env["AI_OUT"]) (await import("node:fs")).writeFileSync(process.env["AI_OUT"], JSON.stringify(r.drafts.map((d) => ({ to: d.recipient_name, source: d.source, subject: d.subject, body: d.body })), null, 1));
    expect(r.drafts.length).toBeGreaterThan(0);
  }, 60_000);

  describe("over HTTP", () => {
    let up = false;
    beforeAll(async () => { up = await h.appUp(); });
    it("serves the couple's follow-ups and redirects the old demo link to the latest change", async ({ skip }) => {
      if (!up) skip();
      expect((await h.get(`/message/${version}`, couple.cookie)).status).toBe(200);
      const latest = (await h.admin.from("weddings").select("schedule_version").eq("id", w).single()).data!.schedule_version;
      expect((await h.get("/message/printer-followup", couple.cookie)).headers.get("location")).toContain(`/message/${latest}`);
      expect((await h.get(`/message/${version}`, planner.cookie)).headers.get("location")).toContain("/planner");
    });
  });
});
