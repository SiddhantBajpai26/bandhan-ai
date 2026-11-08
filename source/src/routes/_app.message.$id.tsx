import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Loader2, Mail, Pencil, RotateCcw, Send, Sparkles, Undo2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AiUsage } from "@/components/wedflow/AiUsage";
import { AiLabel, Panel } from "@/components/wedflow/status";
import { decideMessage, editMessage, getChangeMessages } from "@/lib/messages.functions";
import type { MessageDraft } from "@/lib/messages.server";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

// /message/<n>: follow-ups for the change that produced schedule version n.
export const Route = createFileRoute("/_app/message/$id")({
  beforeLoad: ({ params, context }) => {
    if (/^\d+$/.test(params.id)) return;
    // Old demo link (/message/printer-followup) → the follow-ups for the latest approved change.
    const v = context.plan.lastChange?.version;
    throw v ? redirect({ to: "/message/$id", params: { id: String(v) } }) : redirect({ to: "/dashboard" });
  },
  head: appHead("Follow-up messages", "Review the AI-drafted follow-ups for an approved change before anything is sent."),
  component: MessagesPage,
});

function MessagesPage() {
  const { id } = Route.useParams();
  const version = Number(id);
  const queryClient = useQueryClient();
  const key = ["change-messages", version];
  const q = useQuery({
    queryKey: key,
    queryFn: async () => {
      const r = await getChangeMessages({ data: { version } });
      void queryClient.invalidateQueries({ queryKey: ["ai-usage"] });
      return r;
    },
    staleTime: Infinity,
  });
  const [retrying, setRetrying] = useState(false);
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const retryAi = async () => {
    setRetrying(true);
    queryClient.setQueryData(key, await getChangeMessages({ data: { version, retryAi: true } }));
    void queryClient.invalidateQueries({ queryKey: ["ai-usage"] });
    setRetrying(false);
  };

  const data = q.data;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/dashboard" className="hover:text-primary">Dashboard</Link><span>/</span><span>Follow-up messages</span>
      </div>
      {!data ? (
        <Panel><p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Bandhan AI is drafting follow-ups for everyone affected…</p></Panel>
      ) : !data.change ? (
        <Panel><p className="text-sm text-muted-foreground">There's no approved change here. <Link to="/dashboard" className="text-primary underline">Back to dashboard</Link></p></Panel>
      ) : (<>
        <div className="flex items-center gap-2 rounded-xl border border-ontrack/40 bg-ontrack-soft px-4 py-3 text-sm">
          <Check className="h-4 w-4 shrink-0 text-ontrack" />
          <span>Timeline updated: {data.change.taskTitle} → {data.change.to}{data.change.optionTitle ? ` with “${data.change.optionTitle}”` : ""}. {data.drafts.length ? `${data.drafts.length} follow-up${data.drafts.length === 1 ? " is" : "s are"} ready for review.` : "No one else needs to be told about this change."}</span>
        </div>
        {data.aiError && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed p-4 text-sm">
            <p className="flex-1 text-muted-foreground">AI drafting was unavailable, so some messages use our standard wording, built from your updated schedule. You can send them as they are or edit them.</p>
            <Button variant="outline" size="sm" className="rounded-full" disabled={retrying} onClick={retryAi}>{retrying ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="mr-1 h-3.5 w-3.5" />}Rewrite with AI</Button>
          </div>
        )}
        {data.drafts.map((d) => <MessageCard key={d.id} draft={d} onChange={refresh} />)}
        <AiUsage />
      </>)}
      <div className="flex justify-between text-sm">
        <Link to="/timeline" className="font-semibold text-primary hover:underline">View updated timeline →</Link>
        <Link to="/dashboard" className="text-muted-foreground hover:text-primary">Back to dashboard</Link>
      </div>
    </div>
  );
}

function MessageCard({ draft, onChange }: { draft: MessageDraft; onChange: () => void }) {
  const [editing, setEditing] = useState(false);
  const [subject, setSubject] = useState(draft.subject);
  const [body, setBody] = useState(draft.body);
  const [busy, setBusy] = useState(false);

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) => {
    setBusy(true);
    const r = await fn();
    setBusy(false);
    if (!r.ok) {
      toast.error(r.error ?? "Something went wrong.");
      return;
    }
    if (success) toast.success(success);
    setEditing(false);
    onChange();
  };
  const save = () => act(() => editMessage({ data: { id: draft.id, subject, body } }));
  const approve = async () => {
    if (editing) {
      const saved = await editMessage({ data: { id: draft.id, subject, body } });
      if (!saved.ok) {
        toast.error(saved.error);
        return;
      }
    }
    await act(() => decideMessage({ data: { id: draft.id, decision: "approved" } }), "Approved. Not sent: email delivery isn't connected yet.");
  };
  const copy = async () => {
    await navigator.clipboard.writeText(`${draft.subject}\n\n${draft.body}`);
    toast.success("Copied. Paste it into your email or WhatsApp.");
  };
  const mailto = draft.recipient_email ? `mailto:${draft.recipient_email}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}` : null;

  return (
    <Panel className={draft.status === "dismissed" ? "p-0 opacity-60" : "p-0"}>
      <div className="flex items-center justify-between border-b px-6 py-4">
        {draft.source === "ai" ? <AiLabel>AI-drafted follow-up{draft.edited ? " · edited" : ""}</AiLabel> : <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Standard message{draft.edited ? " · edited" : ""}</span>}
        <span className="text-xs text-muted-foreground">{draft.status === "approved" ? "Approved · not sent" : draft.status === "dismissed" ? "Dismissed" : "Won't send without your approval"}</span>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm">
        <div className="grid grid-cols-[70px_1fr] gap-y-2">
          <span className="text-muted-foreground">To</span><span className="font-semibold">{draft.recipient_name} <span className="font-normal text-muted-foreground">· {draft.recipient_role || (draft.recipient_kind === "vendor" ? "Vendor" : "Family")}{draft.recipient_email ? ` · ${draft.recipient_email}` : ""}</span></span>
          <span className="text-muted-foreground">Via</span><span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{draft.channel}</span>
          <span className="text-muted-foreground">Subject</span>{editing ? <Input value={subject} maxLength={160} onChange={(e) => setSubject(e.target.value)} className="h-8 bg-background" /> : <span className="font-semibold">{draft.subject}</span>}
        </div>
        {editing ? (
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} maxLength={3000} className="bg-background font-sans" />
        ) : (
          <div className="whitespace-pre-line rounded-xl bg-muted/50 p-5 leading-relaxed">{draft.body}</div>
        )}
      </div>
      <div className="flex flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
        {draft.status === "approved" ? (<>
          <p className="mr-auto text-xs text-muted-foreground"><Check className="mr-1 inline h-3.5 w-3.5 text-ontrack" />Approved. <b>Not sent:</b> email delivery isn't connected yet, so send it yourself.</p>
          <Button variant="outline" className="rounded-full" onClick={copy}><Copy className="mr-1 h-4 w-4" />Copy</Button>
          {mailto && <Button asChild className="rounded-full"><a href={mailto}><Send className="mr-1 h-4 w-4" />Open in email</a></Button>}
        </>) : draft.status === "dismissed" ? (
          <Button variant="ghost" className="rounded-full" disabled={busy} onClick={() => act(() => decideMessage({ data: { id: draft.id, decision: "draft" } }))}><Undo2 className="mr-1 h-4 w-4" />Restore</Button>
        ) : (<>
          <Button variant="ghost" className="rounded-full" disabled={busy} onClick={() => act(() => decideMessage({ data: { id: draft.id, decision: "dismissed" } }), "Dismissed. Nothing was sent.")}><X className="mr-1 h-4 w-4" />Dismiss</Button>
          {editing ? <Button variant="outline" className="rounded-full" disabled={busy} onClick={save}><Check className="mr-1 h-4 w-4" />Save edits</Button>
            : <Button variant="outline" className="rounded-full" onClick={() => setEditing(true)}><Pencil className="mr-1 h-4 w-4" />Edit</Button>}
          <Button className="rounded-full px-6" disabled={busy} onClick={approve}>{busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1 h-4 w-4" />}Approve</Button>
        </>)}
      </div>
    </Panel>
  );
}
