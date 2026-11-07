import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { Check, Mail, Pencil, Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AiLabel, Panel } from "@/components/wedflow/status";
import { setDemo, useDemo, usePlan } from "@/data/store";
import { messages, printingDelay } from "@/data/wedding";
import { appHead } from "@/lib/meta";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/message/$id")({
  loader: ({ params }) => {
    const m = messages.find((x) => x.id === params.id);
    if (!m) throw notFound();
    return m;
  },
  head: appHead("Stakeholder message", "Review the AI-drafted follow-up message before it's sent."),
  component: MessagePage,
});

function MessagePage() {
  const msg = Route.useLoaderData();
  const demo = useDemo();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [body, setBody] = useState(demo.messageBody ?? msg.body);
  const { lastChange } = usePlan();
  const option = lastChange?.taskKey === printingDelay.taskId && lastChange.optionTitle ? { title: lastChange.optionTitle } : undefined;

  const send = () => {
    setDemo({ messageSent: true, messageBody: body });
    toast.success("Message sent to Kalamkari Press", { description: "Logged against the Invitation Printing task." });
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link to="/dashboard" className="hover:text-primary">Dashboard</Link><span>/</span>
        <Link to="/replan/$id" params={{ id: printingDelay.id }} className="hover:text-primary">Change impact</Link><span>/</span><span>Message</span>
      </div>
      {option && (
        <div className="flex items-center gap-2 rounded-xl border border-ontrack/40 bg-ontrack-soft px-4 py-3 text-sm">
          <Check className="h-4 w-4 text-ontrack" />Timeline updated with “{option.title}”. One follow-up is ready for review.
        </div>
      )}
      <Panel className="p-0">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <AiLabel>AI-drafted follow-up</AiLabel>
          <span className="text-xs text-muted-foreground">Won't send without your approval</span>
        </div>
        <div className="space-y-3 px-6 py-5 text-sm">
          <div className="grid grid-cols-[70px_1fr] gap-y-2">
            <span className="text-muted-foreground">To</span><span className="font-semibold">{msg.toName} <span className="font-normal text-muted-foreground">· {msg.toRole}</span></span>
            <span className="text-muted-foreground">Via</span><span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{msg.channel}</span>
            <span className="text-muted-foreground">Subject</span><span className="font-semibold">{msg.subject}</span>
          </div>
          {editing ? (
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={14} className="bg-background font-sans" />
          ) : (
            <div className="whitespace-pre-line rounded-xl bg-muted/50 p-5 leading-relaxed">{body}</div>
          )}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t px-6 py-4 sm:flex-row sm:justify-end">
          {demo.messageSent ? (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-ontrack"><Check className="h-4 w-4" />Sent</span>
          ) : (
            <>
              <Button variant="outline" className="rounded-full" onClick={() => setEditing((e) => !e)}><Pencil className="mr-1 h-4 w-4" />{editing ? "Done editing" : "Edit"}</Button>
              <Button className="rounded-full px-6" onClick={send}><Send className="mr-1 h-4 w-4" />Approve & Send</Button>
            </>
          )}
        </div>
      </Panel>
      <div className="flex justify-between text-sm">
        <Link to="/timeline" className="font-semibold text-primary hover:underline">View updated timeline →</Link>
        <Link to="/dashboard" className="text-muted-foreground hover:text-primary">Back to dashboard</Link>
      </div>
    </div>
  );
}
